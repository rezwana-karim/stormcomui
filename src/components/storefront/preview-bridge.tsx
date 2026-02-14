'use client';

/**
 * Preview Bridge Script
 *
 * Client component mounted on the storefront when rendered inside the
 * editor iframe (?preview=true). Listens for postMessage events from the
 * parent editor window:
 *
 * - STORMCOM_UPDATE_CONFIG: Receives updated StorefrontConfig and applies
 *   CSS variable overrides AND updates section content dynamically.
 * - STORMCOM_SET_INSPECTOR: Enables click-to-select mode where clicking
 *   any element with data-section-id sends a SELECT_SECTION message back.
 *
 * This component renders nothing visible — it's purely a side-effect bridge.
 */

import { useEffect, useState, useCallback } from 'react';
import type { StorefrontConfig } from '@/lib/storefront/types';

export function PreviewBridge() {
  const [inspectorMode, setInspectorMode] = useState(false);

  // ─── PostMessage listener ───────────────────────────────────────────
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Only accept messages from same origin (parent editor)
      if (event.origin !== window.location.origin) return;

      const data = event.data;
      if (!data || typeof data.type !== 'string') return;

      switch (data.type) {
        case 'STORMCOM_UPDATE_CONFIG': {
          const newConfig = data.config as StorefrontConfig;
          if (newConfig) {
            // Apply theme CSS variables
            if (newConfig.theme) {
              applyThemeVariables(newConfig.theme);
              applyCustomCSS(newConfig.theme.customCSS);
            }
            
            // Update section content dynamically
            updateSectionContent(newConfig);
          }
          break;
        }
        case 'STORMCOM_SET_INSPECTOR': {
          setInspectorMode(!!data.enabled);
          break;
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // ─── Inspector mode: click-to-select sections ──────────────────────
  const handleClick = useCallback(
    (e: MouseEvent) => {
      if (!inspectorMode) return;

      const target = e.target as HTMLElement;
      const section = target.closest('[data-section-id]');
      if (section && window.parent !== window) {
        e.preventDefault();
        e.stopPropagation();
        window.parent.postMessage(
          {
            type: 'STORMCOM_SELECT_SECTION',
            sectionId: section.getAttribute('data-section-id'),
          },
          window.location.origin,
        );
      }
    },
    [inspectorMode],
  );

  useEffect(() => {
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [handleClick]);

  // ─── Inspector mode: highlight hover ────────────────────────────────
  useEffect(() => {
    if (!inspectorMode) return;

    // Add a class to the body so CSS can style data-section-id elements
    document.body.classList.add('stormcom-inspector-active');
    return () => {
      document.body.classList.remove('stormcom-inspector-active');
    };
  }, [inspectorMode]);

  // Render nothing — purely side-effect
  return (
    <>
      {inspectorMode && (
        <style>{`
          .stormcom-inspector-active [data-section-id] {
            outline: 2px dashed transparent;
            outline-offset: 2px;
            transition: outline-color 0.15s ease;
            cursor: pointer;
          }
          .stormcom-inspector-active [data-section-id]:hover {
            outline-color: hsl(221.2 83.2% 53.3%);
            outline-style: solid;
          }
        `}</style>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Apply theme CSS variables to the document root
// ---------------------------------------------------------------------------

function applyThemeVariables(theme: StorefrontConfig['theme']) {
  const root = document.documentElement;
  const { colors } = theme;

  if (colors.primary) root.style.setProperty('--color-primary', colors.primary);
  if (colors.secondary) root.style.setProperty('--color-secondary', colors.secondary);
  if (colors.accent) root.style.setProperty('--color-accent', colors.accent);
  if (colors.background) root.style.setProperty('--color-background', colors.background);
  if (colors.foreground) root.style.setProperty('--color-foreground', colors.foreground);
  if (colors.muted) root.style.setProperty('--color-muted', colors.muted);
}

// ---------------------------------------------------------------------------
// Inject or update custom CSS from theme editor
// ---------------------------------------------------------------------------

const CUSTOM_CSS_STYLE_ID = 'stormcom-custom-css';

function applyCustomCSS(customCSS: string | undefined) {
  let styleEl = document.getElementById(CUSTOM_CSS_STYLE_ID) as HTMLStyleElement | null;

  if (!customCSS) {
    styleEl?.remove();
    return;
  }

  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = CUSTOM_CSS_STYLE_ID;
    document.head.appendChild(styleEl);
  }

  styleEl.textContent = customCSS;
}

// ---------------------------------------------------------------------------
// Update section content dynamically using Custom Events (React-safe)
// ---------------------------------------------------------------------------
// Instead of directly mutating React-rendered DOM nodes (which can break
// React reconciliation), we broadcast config updates via CustomEvent.
// Storefront components can listen for this event and update their state.
//
// For now, we use a hybrid approach for backward compatibility:
// - Emit custom event for future React-based updates
// - Use careful DOM manipulation with React-safe patterns
// ---------------------------------------------------------------------------

function updateSectionContent(config: StorefrontConfig) {
  // Emit custom event for React components to subscribe to
  if (typeof window !== 'undefined') {
    const event = new CustomEvent('stormcom:configUpdate', {
      detail: config,
    });
    window.dispatchEvent(event);
  }

  // For backward compatibility, update content carefully
  // TODO: Migrate to full React state-based approach in P1
  
  // Update Hero Section
  if (config.hero) {
    const heroSection = document.querySelector('[data-section-id="hero"]');
    if (heroSection) {
      // Update title
      const titleElement = heroSection.querySelector('[data-hero-title]');
      if (titleElement && config.hero.title !== undefined) {
        // Only update if different to avoid triggering React reconciliation
        if (titleElement.textContent !== config.hero.title) {
          titleElement.textContent = config.hero.title;
        }
      }
      
      // Update subtitle
      const subtitleElement = heroSection.querySelector('[data-hero-subtitle]');
      if (subtitleElement && config.hero.subtitle !== undefined) {
        if (subtitleElement.textContent !== config.hero.subtitle) {
          subtitleElement.textContent = config.hero.subtitle;
        }
      }
      
      // Update primary button
      const primaryButton = heroSection.querySelector('[data-hero-primary-button]');
      if (primaryButton && config.hero.primaryCTA) {
        if (primaryButton.textContent !== (config.hero.primaryCTA.text || '')) {
          primaryButton.textContent = config.hero.primaryCTA.text || '';
        }
        if (config.hero.primaryCTA.link && primaryButton.getAttribute('href') !== config.hero.primaryCTA.link) {
          primaryButton.setAttribute('href', config.hero.primaryCTA.link);
        }
      }
      
      // Update secondary button
      const secondaryButton = heroSection.querySelector('[data-hero-secondary-button]');
      if (secondaryButton && config.hero.secondaryCTA) {
        if (secondaryButton.textContent !== (config.hero.secondaryCTA.text || '')) {
          secondaryButton.textContent = config.hero.secondaryCTA.text || '';
        }
        if (config.hero.secondaryCTA.link && secondaryButton.getAttribute('href') !== config.hero.secondaryCTA.link) {
          secondaryButton.setAttribute('href', config.hero.secondaryCTA.link);
        }
      }
      
      // Toggle visibility using CSS class instead of inline style
      if (config.hero.enabled === false) {
        heroSection.classList.add('hidden');
      } else {
        heroSection.classList.remove('hidden');
      }
    }
  }
  
  // Update other sections visibility
  // Use canonical section IDs (camelCase) to match data-section-id attributes
  const sections: Array<keyof StorefrontConfig> = [
    'trustBadges',
    'categories',
    'featuredProducts',
    'testimonials',
    'brands',
    'newsletter',
    'discountBanners'
  ];
  
  sections.forEach((sectionKey) => {
    const sectionConfig = config[sectionKey];
    if (sectionConfig && typeof sectionConfig === 'object' && 'enabled' in sectionConfig) {
      // Use camelCase directly for data-section-id lookup to match SectionId type
      const sectionElement = document.querySelector(`[data-section-id="${sectionKey}"]`);
      if (sectionElement) {
        // Use CSS class instead of inline style for better React compatibility
        if (sectionConfig.enabled === false) {
          sectionElement.classList.add('hidden');
        } else {
          sectionElement.classList.remove('hidden');
        }
      }
    }
  });
}
