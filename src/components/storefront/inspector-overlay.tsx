'use client';

/**
 * Inspector Overlay
 *
 * Visual overlay for inspector mode that shows section boundaries,
 * edit buttons, and highlights on hover. Communicates with the parent
 * editor window via PostMessage to select sections.
 *
 * Accessibility: Keyboard navigation, focus management, ARIA attributes
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';

interface InspectorOverlayProps {
  enabled?: boolean;
}

export function InspectorOverlay({ enabled: enabledProp }: InspectorOverlayProps) {
  const [inspectorMode, setInspectorMode] = useState(enabledProp ?? false);
  const [hoveredSection, setHoveredSection] = useState<string | null>(null);
  const [hoveredRect, setHoveredRect] = useState<DOMRect | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Sync external enabled prop with internal state
  useEffect(() => {
    if (enabledProp !== undefined) {
      setInspectorMode(enabledProp);
      if (!enabledProp) {
        setHoveredSection(null);
        setHoveredRect(null);
      }
    }
  }, [enabledProp]);

  // ─── PostMessage listener ───────────────────────────────────────────
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Only accept messages from same origin (parent editor)
      if (event.origin !== window.location.origin) return;

      const data = event.data;
      if (!data || typeof data.type !== 'string') return;

      if (data.type === 'STORMCOM_SET_INSPECTOR') {
        setInspectorMode(!!data.enabled);
        if (!data.enabled) {
          setHoveredSection(null);
          setHoveredRect(null);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // ─── Track hovered section ─────────────────────────────────────────
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!inspectorMode) return;

      const target = e.target as HTMLElement;
      const section = target.closest('[data-section-id]') as HTMLElement;

      if (section) {
        const sectionId = section.getAttribute('data-section-id');
        if (sectionId !== hoveredSection) {
          setHoveredSection(sectionId);
          setHoveredRect(section.getBoundingClientRect());
        }
      } else if (hoveredSection !== null) {
        setHoveredSection(null);
        setHoveredRect(null);
      }
    },
    [inspectorMode, hoveredSection],
  );

  useEffect(() => {
    if (inspectorMode) {
      document.addEventListener('mousemove', handleMouseMove);
      return () => document.removeEventListener('mousemove', handleMouseMove);
    }
  }, [inspectorMode, handleMouseMove]);

  // ─── Handle section selection ──────────────────────────────────────
  const handleSelectSection = useCallback(
    (sectionId: string) => {
      if (window.parent !== window) {
        window.parent.postMessage(
          {
            type: 'STORMCOM_SELECT_SECTION',
            sectionId,
          },
          window.location.origin,
        );
      }
    },
    [],
  );

  // ─── Handle click to edit ──────────────────────────────────────────
  const handleClick = useCallback(
    (e: MouseEvent) => {
      if (!inspectorMode) return;

      const target = e.target as HTMLElement;
      const section = target.closest('[data-section-id]');

      if (section) {
        e.preventDefault();
        e.stopPropagation();
        const sectionId = section.getAttribute('data-section-id');
        if (sectionId) {
          handleSelectSection(sectionId);
        }
      }
    },
    [inspectorMode, handleSelectSection],
  );

  useEffect(() => {
    if (inspectorMode) {
      document.addEventListener('click', handleClick, true);
      return () => document.removeEventListener('click', handleClick, true);
    }
  }, [inspectorMode, handleClick]);

  // ─── Keyboard navigation ───────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!inspectorMode) return;

      // Escape to exit inspector mode
      if (e.key === 'Escape') {
        if (window.parent !== window) {
          window.parent.postMessage(
            {
              type: 'STORMCOM_SET_INSPECTOR',
              enabled: false,
            },
            window.location.origin,
          );
        }
      }

      // Enter to select hovered section
      if (e.key === 'Enter' && hoveredSection) {
        handleSelectSection(hoveredSection);
      }
    },
    [inspectorMode, hoveredSection, handleSelectSection],
  );

  useEffect(() => {
    if (inspectorMode) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [inspectorMode, handleKeyDown]);

  // ─── Add inspector class to body ───────────────────────────────────
  useEffect(() => {
    if (inspectorMode) {
      document.body.classList.add('stormcom-inspector-active');
      return () => {
        document.body.classList.remove('stormcom-inspector-active');
      };
    }
  }, [inspectorMode]);

  if (!inspectorMode || !hoveredSection || !hoveredRect) return null;

  // Calculate overlay position (fixed position relative to viewport)
  const overlayStyle = {
    position: 'fixed' as const,
    top: hoveredRect.top,
    left: hoveredRect.left,
    width: hoveredRect.width,
    height: hoveredRect.height,
    pointerEvents: 'none' as const,
  };

  return (
    <>
      {/* Global inspector styles */}
      <style>{`
        .stormcom-inspector-active [data-section-id] {
          outline: 2px dashed transparent;
          outline-offset: -2px;
          transition: outline-color 0.15s ease;
          cursor: pointer;
          position: relative;
        }
        .stormcom-inspector-active [data-section-id]:hover {
          outline-color: hsl(221.2 83.2% 53.3%);
          outline-style: solid;
        }
        .stormcom-inspector-active {
          cursor: crosshair !important;
        }
      `}</style>

      {/* Overlay with edit button */}
      <div
        ref={overlayRef}
        style={overlayStyle}
        className="z-50"
        role="region"
        aria-label={`Editing ${hoveredSection} section`}
      >
        {/* Semi-transparent overlay */}
        <div
          className="absolute inset-0 bg-primary/10 border-2 border-primary rounded pointer-events-none"
          aria-hidden="true"
        />

        {/* Edit button toolbar */}
        <div
          className="absolute top-2 right-2 flex items-center gap-2"
          style={{ pointerEvents: 'auto' }}
        >
          <Button
            size="sm"
            className="h-7 px-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleSelectSection(hoveredSection);
            }}
            aria-label={`Edit ${hoveredSection} section`}
          >
            <Pencil className="h-3 w-3 mr-1" />
            Edit
          </Button>
        </div>

        {/* Section label */}
        <div
          className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs font-medium px-2 py-1 rounded shadow-lg pointer-events-none"
          aria-hidden="true"
        >
          {formatSectionName(hoveredSection)}
        </div>
      </div>

      {/* Keyboard shortcut hint */}
      <div
        className="fixed bottom-4 right-4 bg-background/95 backdrop-blur-sm border rounded-lg shadow-lg p-3 text-xs z-50"
        role="status"
        aria-live="polite"
      >
        <div className="font-medium mb-1">Inspector Mode Active</div>
        <div className="space-y-0.5 text-muted-foreground">
          <div><kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">Click</kbd> to edit section</div>
          <div><kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">Enter</kbd> to select</div>
          <div><kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono">Esc</kbd> to exit</div>
        </div>
      </div>
    </>
  );
}

/**
 * Format section ID for display
 */
function formatSectionName(sectionId: string): string {
  // Convert camelCase to Title Case
  return sectionId
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}
