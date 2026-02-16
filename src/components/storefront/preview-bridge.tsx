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
// Tailwind CSS v4 `@theme inline` maps `--color-primary: var(--primary)`.
// We set BOTH the base variable (`--primary`) AND the Tailwind-mapped
// variable (`--color-primary`) so the cascade works regardless of
// how Tailwind resolves `bg-primary` / `text-primary` utilities.
// A `<style>` fallback is also injected for extra specificity.
// ---------------------------------------------------------------------------

const THEME_STYLE_ID = 'stormcom-theme-overrides';

/**
 * Derive a high-contrast foreground color from a hex background.
 * Uses relative luminance to pick white or near-black.
 */
function getContrastForeground(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#020617' : '#fafafa';
}

function applyThemeVariables(theme: StorefrontConfig['theme']) {
  const root = document.documentElement;
  const { colors } = theme;

  // ── 1. Set base + mapped color variables via inline style ───────────
  const colorEntries: Array<{ key: keyof typeof colors; cssName: string }> = [
    { key: 'primary', cssName: 'primary' },
    { key: 'secondary', cssName: 'secondary' },
    { key: 'accent', cssName: 'accent' },
    { key: 'background', cssName: 'background' },
    { key: 'foreground', cssName: 'foreground' },
    { key: 'muted', cssName: 'muted' },
  ];

  const cssOverrides: string[] = [];

  for (const { key, cssName } of colorEntries) {
    const value = colors[key];
    if (!value) continue;

    // Set on documentElement for immediate cascade
    root.style.setProperty(`--${cssName}`, value);
    root.style.setProperty(`--color-${cssName}`, value);

    // Collect for <style> fallback
    cssOverrides.push(`--${cssName}: ${value};`);
    cssOverrides.push(`--color-${cssName}: ${value};`);
  }

  // ── 2. Auto-derive foreground variants for contrast ─────────────────
  const fgDerivations: Array<{
    base: keyof typeof colors;
    fgVar: string;
  }> = [
    { base: 'primary', fgVar: 'primary-foreground' },
    { base: 'secondary', fgVar: 'secondary-foreground' },
    { base: 'accent', fgVar: 'accent-foreground' },
    { base: 'muted', fgVar: 'muted-foreground' },
  ];

  for (const { base, fgVar } of fgDerivations) {
    const bgValue = colors[base];
    if (!bgValue) continue;
    const fg = getContrastForeground(bgValue);
    root.style.setProperty(`--${fgVar}`, fg);
    root.style.setProperty(`--color-${fgVar}`, fg);
    cssOverrides.push(`--${fgVar}: ${fg};`);
    cssOverrides.push(`--color-${fgVar}: ${fg};`);
  }

  // ── 3. Sync card/popover with background/foreground ─────────────────
  if (colors.background) {
    for (const v of ['card', 'popover']) {
      root.style.setProperty(`--${v}`, colors.background);
      root.style.setProperty(`--color-${v}`, colors.background);
      cssOverrides.push(`--${v}: ${colors.background};`);
      cssOverrides.push(`--color-${v}: ${colors.background};`);
    }
  }
  if (colors.foreground) {
    for (const v of ['card-foreground', 'popover-foreground']) {
      root.style.setProperty(`--${v}`, colors.foreground);
      root.style.setProperty(`--color-${v}`, colors.foreground);
      cssOverrides.push(`--${v}: ${colors.foreground};`);
      cssOverrides.push(`--color-${v}: ${colors.foreground};`);
    }
  }

  // ── 4. Typography ───────────────────────────────────────────────────
  if (theme.typography) {
    if (theme.typography.baseFontSize) {
      root.style.fontSize = `${theme.typography.baseFontSize}px`;
    }

    const fontMap: Record<string, string> = {
      inter: '"Inter", system-ui, sans-serif',
      geist: 'var(--font-geist-sans), system-ui, sans-serif',
      roboto: '"Roboto", system-ui, sans-serif',
      poppins: '"Poppins", system-ui, sans-serif',
      playfair: '"Playfair Display", Georgia, serif',
      montserrat: '"Montserrat", system-ui, sans-serif',
    };

    if (theme.typography.fontFamily) {
      const stack = fontMap[theme.typography.fontFamily] ?? fontMap.geist;
      root.style.setProperty('--font-sans', stack);
      cssOverrides.push(`--font-sans: ${stack};`);
    }

    if (theme.typography.headingFontFamily) {
      const stack = fontMap[theme.typography.headingFontFamily] ?? fontMap.geist;
      root.style.setProperty('--font-heading', stack);
      cssOverrides.push(`--font-heading: ${stack};`);
    }
  }

  // ── 5. Border radius ───────────────────────────────────────────────
  if (theme.borderRadius) {
    const radiusMap: Record<string, string> = {
      none: '0',
      sm: '0.25rem',
      md: '0.5rem',
      lg: '0.625rem',
      xl: '1rem',
    };
    const r = radiusMap[theme.borderRadius] ?? '0.625rem';
    root.style.setProperty('--radius', r);
    cssOverrides.push(`--radius: ${r};`);
  }

  // ── 6. Inject <style> fallback with high specificity ────────────────
  let styleEl = document.getElementById(THEME_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = THEME_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `:root {\n  ${cssOverrides.join('\n  ')}\n}`;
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
