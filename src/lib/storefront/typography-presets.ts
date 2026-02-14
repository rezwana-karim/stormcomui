/**
 * Typography Presets for Theme Editor
 *
 * Predefined font pairings and typography scales following
 * modern design best practices and WCAG readability guidelines.
 */

import type { TypographySettings, FontFamily } from './types';

/**
 * Typography preset definition
 */
export interface TypographyPreset {
  id: string;
  name: string;
  description: string;
  preview: {
    heading: string;
    body: string;
  };
  settings: TypographySettings;
}

/**
 * Predefined typography presets with harmonious font pairings
 */
export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  {
    id: 'modern-sans',
    name: 'Modern Sans',
    description: 'Clean and professional with Inter',
    preview: {
      heading: 'Aa',
      body: 'The quick brown fox jumps',
    },
    settings: {
      fontFamily: 'inter',
      headingFontFamily: 'inter',
      baseFontSize: 16,
      headingScale: 1.25,
    },
  },
  {
    id: 'elegant-serif',
    name: 'Elegant Serif',
    description: 'Sophisticated with Playfair Display',
    preview: {
      heading: 'Aa',
      body: 'The quick brown fox jumps',
    },
    settings: {
      fontFamily: 'roboto',
      headingFontFamily: 'playfair',
      baseFontSize: 16,
      headingScale: 1.333,
    },
  },
  {
    id: 'bold-impact',
    name: 'Bold Impact',
    description: 'Strong presence with Montserrat',
    preview: {
      heading: 'Aa',
      body: 'The quick brown fox jumps',
    },
    settings: {
      fontFamily: 'roboto',
      headingFontFamily: 'montserrat',
      baseFontSize: 16,
      headingScale: 1.4,
    },
  },
  {
    id: 'friendly-rounded',
    name: 'Friendly Rounded',
    description: 'Approachable with Poppins',
    preview: {
      heading: 'Aa',
      body: 'The quick brown fox jumps',
    },
    settings: {
      fontFamily: 'inter',
      headingFontFamily: 'poppins',
      baseFontSize: 15,
      headingScale: 1.3,
    },
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    description: 'Refined simplicity with Geist',
    preview: {
      heading: 'Aa',
      body: 'The quick brown fox jumps',
    },
    settings: {
      fontFamily: 'geist',
      headingFontFamily: 'geist',
      baseFontSize: 16,
      headingScale: 1.2,
    },
  },
  {
    id: 'classic-editorial',
    name: 'Classic Editorial',
    description: 'Timeless elegance',
    preview: {
      heading: 'Aa',
      body: 'The quick brown fox jumps',
    },
    settings: {
      fontFamily: 'inter',
      headingFontFamily: 'playfair',
      baseFontSize: 17,
      headingScale: 1.414,
    },
  },
];

/**
 * Font weight recommendations for headings
 */
export const HEADING_WEIGHTS: Record<FontFamily, number> = {
  inter: 700,
  roboto: 700,
  poppins: 600,
  playfair: 700,
  montserrat: 700,
  geist: 600,
};

/**
 * Calculate heading sizes based on scale and base size
 * Following modular scale principles for visual hierarchy
 * Centers the scale around h4 = base size for realistic results
 */
export function calculateHeadingSizes(
  baseFontSize: number,
  scale: number,
): {
  h1: number;
  h2: number;
  h3: number;
  h4: number;
  h5: number;
  h6: number;
} {
  // Center the scale around h4 = base size
  // This produces realistic heading sizes:
  // - h1-h3 are larger than base
  // - h4 equals base
  // - h5-h6 are smaller than base
  return {
    h1: Math.round(baseFontSize * Math.pow(scale, 3)),
    h2: Math.round(baseFontSize * Math.pow(scale, 2)),
    h3: Math.round(baseFontSize * scale),
    h4: baseFontSize,
    h5: Math.round(baseFontSize / scale),
    h6: Math.round(baseFontSize / Math.pow(scale, 2)),
  };
}

/**
 * Get a typography preset by ID
 */
export function getTypographyPreset(
  id: string,
): TypographyPreset | undefined {
  return TYPOGRAPHY_PRESETS.find((preset) => preset.id === id);
}

/**
 * Apply a typography preset to current settings
 */
export function applyTypographyPreset(
  preset: TypographyPreset,
  currentSettings: TypographySettings,
): TypographySettings {
  return {
    ...currentSettings,
    ...preset.settings,
  };
}

/**
 * Font categories for organized display
 */
export const FONT_CATEGORIES = [
  {
    id: 'sans-serif',
    name: 'Sans Serif',
    description: 'Clean and modern',
    fonts: ['inter', 'roboto', 'poppins', 'montserrat', 'geist'] as FontFamily[],
  },
  {
    id: 'serif',
    name: 'Serif',
    description: 'Classic and elegant',
    fonts: ['playfair'] as FontFamily[],
  },
] as const;
