'use client';

/**
 * Inspector Overlay
 *
 * Visual overlay that highlights storefront sections in the preview iframe.
 * Controlled via postMessage from the editor; renders highlight outlines,
 * labels, and handles click-to-select for section editing.
 *
 * Renders INSIDE the storefront pages (loaded in preview iframe)
 * alongside PreviewBridge, and communicates via CustomEvents.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { SectionId } from '@/lib/storefront/types';

interface InspectorState {
  active: boolean;
  hoveredSection: SectionId | null;
  selectedSection: SectionId | null;
}

const SECTION_LABELS: Record<string, string> = {
  hero: 'Hero Banner',
  trustBadges: 'Trust Badges',
  categories: 'Categories',
  featuredProducts: 'Featured Products',
  testimonials: 'Testimonials',
  brands: 'Brands',
  newsletter: 'Newsletter',
  discountBanners: 'Discount Banners',
  content: 'Custom Content',
};

/**
 * Allowed origins for postMessage security.
 * 
 * This allowlist prevents malicious iframes from sending messages to the inspector.
 * Only messages from the parent editor (running on these origins) are accepted.
 * 
 * Note: In production, this should be restricted to the actual production domain.
 * The current setup allows localhost for development.
 */
const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'https://localhost:3000',
  'https://codestormhub.live',
  'https://www.codestormhub.live',
];

export function InspectorOverlay() {
  const [state, setState] = useState<InspectorState>({
    active: false,
    hoveredSection: null,
    selectedSection: null,
  });
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      // Validate origin to prevent cross-origin message injection
      // Only accept messages from the parent editor domain
      if (!ALLOWED_ORIGINS.includes(e.origin)) {
        console.warn('[InspectorOverlay] Rejected message from unauthorized origin:', e.origin);
        return;
      }

      if (e.data?.type === 'STORMCOM_SET_INSPECTOR') {
        setState((prev) => ({
          ...prev,
          active: e.data.enabled,
          hoveredSection: null,
        }));
      }
      if (e.data?.type === 'STORMCOM_SELECT_SECTION') {
        setState((prev) => ({
          ...prev,
          selectedSection: e.data.sectionId,
        }));
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []); // No dependencies - ALLOWED_ORIGINS is now a constant

  const handleSectionClick = useCallback(
    (sectionId: SectionId) => {
      if (!state.active) return;
      setState((prev) => ({ ...prev, selectedSection: sectionId }));
      
      // Use explicit targetOrigin for security
      // Send message to the parent editor (assumed to be on the same origin)
      // In production with multi-tenant stores on subdomains, this ensures
      // messages only go to the editor origin, not arbitrary domains
      const targetOrigin = ALLOWED_ORIGINS.find(origin => 
        origin.includes(window.location.hostname.replace(/^.*?\./, ''))
      ) || window.location.origin;
      
      window.parent.postMessage(
        { type: 'STORMCOM_SECTION_CLICKED', sectionId },
        targetOrigin,
      );
    },
    [state.active],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!state.active) return;

      if (e.key === 'Escape') {
        setState((prev) => ({
          ...prev,
          selectedSection: null,
          hoveredSection: null,
        }));
        e.preventDefault();
      }

      if (e.key === 'Enter' && state.hoveredSection) {
        handleSectionClick(state.hoveredSection);
        e.preventDefault();
      }
    },
    [state.active, state.hoveredSection, handleSectionClick],
  );

  useEffect(() => {
    if (!state.active) return;

    const sectionElements = document.querySelectorAll<HTMLElement>(
      '[data-section-id]',
    );

    const cleanups: (() => void)[] = [];

    sectionElements.forEach((el) => {
      const enterHandler = () => {
        const id = el.dataset.sectionId as SectionId;
        setState((prev) => ({ ...prev, hoveredSection: id }));
      };
      const leaveHandler = () => {
        setState((prev) => ({ ...prev, hoveredSection: null }));
      };
      const clickHandler = (e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const id = el.dataset.sectionId as SectionId;
        handleSectionClick(id);
      };

      el.addEventListener('mouseenter', enterHandler);
      el.addEventListener('mouseleave', leaveHandler);
      el.addEventListener('click', clickHandler);
      el.style.cursor = 'pointer';

      cleanups.push(() => {
        el.removeEventListener('mouseenter', enterHandler);
        el.removeEventListener('mouseleave', leaveHandler);
        el.removeEventListener('click', clickHandler);
        el.style.cursor = '';
      });
    });

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      cleanups.forEach((fn) => fn());
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [state.active, handleKeyDown, handleSectionClick]);

  if (!state.active) return null;

  return (
    <div
      ref={overlayRef}
      className="pointer-events-none fixed inset-0 z-9999"
      role="status"
      aria-live="polite"
      aria-label="Inspector mode active"
    >
      {/* Highlight outlines rendered via CSS on [data-section-id] elements */}
      <style>{`
        [data-section-id] {
          position: relative;
          transition: outline 150ms ease, outline-offset 150ms ease;
        }
        [data-section-id]:hover {
          outline: 2px dashed hsl(221 83% 53% / 0.6);
          outline-offset: 2px;
        }
        [data-section-id].stormcom-inspector-selected {
          outline: 2px solid hsl(221 83% 53%);
          outline-offset: 2px;
        }
      `}</style>

      {/* Floating label for hovered section */}
      {state.hoveredSection && (
        <SectionLabel
          sectionId={state.hoveredSection}
          variant="hover"
        />
      )}

      {/* Floating label for selected section */}
      {state.selectedSection && state.selectedSection !== state.hoveredSection && (
        <SectionLabel
          sectionId={state.selectedSection}
          variant="selected"
        />
      )}

      {/* Screen reader announcement */}
      <div className="sr-only" aria-live="assertive">
        {state.hoveredSection
          ? `Hovering over ${SECTION_LABELS[state.hoveredSection] ?? state.hoveredSection} section. Press Enter to edit.`
          : ''}
      </div>
    </div>
  );
}

function SectionLabel({
  sectionId,
  variant,
}: {
  sectionId: string;
  variant: 'hover' | 'selected';
}) {
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = document.querySelector(`[data-section-id="${sectionId}"]`);
    if (!el || !labelRef.current) return;

    if (variant === 'selected') {
      el.classList.add('stormcom-inspector-selected');
    }

    const rect = el.getBoundingClientRect();
    labelRef.current.style.top = `${rect.top + window.scrollY - 24}px`;
    labelRef.current.style.left = `${rect.left + 8}px`;

    return () => {
      if (variant === 'selected') {
        el.classList.remove('stormcom-inspector-selected');
      }
    };
  }, [sectionId, variant]);

  const label = SECTION_LABELS[sectionId] ?? sectionId;

  return (
    <div
      ref={labelRef}
      className="pointer-events-none absolute z-10000 px-2 py-0.5 rounded text-[11px] font-medium shadow-sm"
      style={{
        backgroundColor:
          variant === 'selected'
            ? 'hsl(221 83% 53%)'
            : 'hsl(221 83% 53% / 0.85)',
        color: '#fff',
      }}
      aria-hidden="true"
    >
      {label}
    </div>
  );
}
