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
import type { StorefrontConfig, ThemeColors } from '@/lib/storefront/types';
import { FONT_MAP, RADIUS_MAP, getContrastForeground } from '@/lib/storefront/theme-constants';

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
 * Build CSS variable declarations for a color palette.
 * Returns an array of `--var: value;` strings.
 */
function buildColorCSSVars(colors: ThemeColors): string[] {
  const vars: string[] = [];

  const colorEntries: Array<{ key: keyof ThemeColors; cssName: string }> = [
    { key: 'primary', cssName: 'primary' },
    { key: 'secondary', cssName: 'secondary' },
    { key: 'accent', cssName: 'accent' },
    { key: 'background', cssName: 'background' },
    { key: 'foreground', cssName: 'foreground' },
    { key: 'muted', cssName: 'muted' },
  ];

  for (const { key, cssName } of colorEntries) {
    const value = colors[key];
    if (!value) continue;
    vars.push(`--${cssName}: ${value};`);
    vars.push(`--color-${cssName}: ${value};`);
  }

  // Foreground contrast derivations
  const fgDerivations: Array<{ base: keyof ThemeColors; fgVar: string }> = [
    { base: 'primary', fgVar: 'primary-foreground' },
    { base: 'secondary', fgVar: 'secondary-foreground' },
    { base: 'accent', fgVar: 'accent-foreground' },
    { base: 'muted', fgVar: 'muted-foreground' },
  ];

  for (const { base, fgVar } of fgDerivations) {
    const bgValue = colors[base];
    if (!bgValue) continue;
    const fg = getContrastForeground(bgValue);
    vars.push(`--${fgVar}: ${fg};`);
    vars.push(`--color-${fgVar}: ${fg};`);
  }

  // Sync card/popover
  if (colors.background) {
    for (const v of ['card', 'popover']) {
      vars.push(`--${v}: ${colors.background};`);
      vars.push(`--color-${v}: ${colors.background};`);
    }
  }
  if (colors.foreground) {
    for (const v of ['card-foreground', 'popover-foreground']) {
      vars.push(`--${v}: ${colors.foreground};`);
      vars.push(`--color-${v}: ${colors.foreground};`);
    }
  }

  return vars;
}

function applyThemeVariables(theme: StorefrontConfig['theme']) {
  const root = document.documentElement;
  const { colors, colorsDark } = theme;

  // ── 1. Build light block CSS vars ───────────────────────────────────
  const lightVars = buildColorCSSVars(colors);

  // ── 2. Build dark block CSS vars (if dark palette exists) ───────────
  const darkVars = colorsDark ? buildColorCSSVars(colorsDark) : [];

  // ── 3. Shared (non-color) vars go in the light block ────────────────
  const sharedVars: string[] = [];

  if (theme.typography?.fontFamily) {
    const stack = FONT_MAP[theme.typography.fontFamily] ?? FONT_MAP.geist;
    sharedVars.push(`--font-sans: ${stack};`);
  }
  if (theme.typography?.headingFontFamily) {
    const stack = FONT_MAP[theme.typography.headingFontFamily] ?? FONT_MAP.geist;
    sharedVars.push(`--font-heading: ${stack};`);
  }
  if (theme.borderRadius) {
    const r = RADIUS_MAP[theme.borderRadius] ?? '0.625rem';
    sharedVars.push(`--radius: ${r};`);
  }

  // ── 4. Scope font-size to [data-storefront-root] ───────────────────
  if (theme.typography?.baseFontSize) {
    const storefrontRoot = document.querySelector('[data-storefront-root]') as HTMLElement | null;
    if (storefrontRoot) {
      storefrontRoot.style.fontSize = `${theme.typography.baseFontSize}px`;
    }
  }

  // ── 5. Remove any previously-set inline color properties ────────────
  // This ensures the .dark class can switch palettes via the style tag
  // instead of being blocked by inline specificity.
  const inlineColorProps = [
    '--primary', '--color-primary',
    '--secondary', '--color-secondary',
    '--accent', '--color-accent',
    '--background', '--color-background',
    '--foreground', '--color-foreground',
    '--muted', '--color-muted',
    '--primary-foreground', '--color-primary-foreground',
    '--secondary-foreground', '--color-secondary-foreground',
    '--accent-foreground', '--color-accent-foreground',
    '--muted-foreground', '--color-muted-foreground',
    '--card', '--color-card',
    '--card-foreground', '--color-card-foreground',
    '--popover', '--color-popover',
    '--popover-foreground', '--color-popover-foreground',
  ];
  for (const prop of inlineColorProps) {
    root.style.removeProperty(prop);
  }

  // ── 6. Inject <style> tag with light + dark blocks ──────────────────
  const allLightVars = [...lightVars, ...sharedVars];
  let css = `:root {\n  ${allLightVars.join('\n  ')}\n}`;
  if (darkVars.length > 0) {
    css += `\n:root.dark {\n  ${darkVars.join('\n  ')}\n}`;
  }

  let styleEl = document.getElementById(THEME_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = THEME_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = css;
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
// All content updates are broadcast via CustomEvent. React components
// subscribe to this event and update their own state, avoiding direct
// DOM manipulation that breaks React reconciliation.
//
// Section visibility is managed via a dynamic <style> tag with CSS rules
// rather than classList manipulation, keeping React's vDOM in sync.
// ---------------------------------------------------------------------------

const VISIBILITY_STYLE_ID = 'stormcom-section-visibility';

function updateSectionContent(config: StorefrontConfig) {
  // Broadcast config to all React components via CustomEvent
  if (typeof window !== 'undefined') {
    const event = new CustomEvent('stormcom:configUpdate', {
      detail: config,
    });
    window.dispatchEvent(event);
  }

  // Manage section visibility via CSS rules (safe — does not touch React nodes)
  const visibilityRules: string[] = [];

  if (config.hero?.enabled === false) {
    visibilityRules.push('[data-section-id="hero"] { display: none !important; }');
  }

  const sections: Array<keyof StorefrontConfig> = [
    'trustBadges',
    'categories',
    'featuredProducts',
    'testimonials',
    'brands',
    'newsletter',
    'discountBanners',
    'content',
    'newArrivals',
    'bestSellers',
  ];

  for (const sectionKey of sections) {
    const sectionConfig = config[sectionKey];
    if (
      sectionConfig &&
      typeof sectionConfig === 'object' &&
      'enabled' in sectionConfig &&
      sectionConfig.enabled === false
    ) {
      visibilityRules.push(
        `[data-section-id="${sectionKey}"] { display: none !important; }`,
      );
    }
  }

  let visibilityEl = document.getElementById(VISIBILITY_STYLE_ID) as HTMLStyleElement | null;
  if (visibilityRules.length > 0) {
    if (!visibilityEl) {
      visibilityEl = document.createElement('style');
      visibilityEl.id = VISIBILITY_STYLE_ID;
      document.head.appendChild(visibilityEl);
    }
    visibilityEl.textContent = visibilityRules.join('\n');
  } else {
    visibilityEl?.remove();
  }
}
