/**
 * Typography Presets
 *
 * 6 curated presets with modular scale ratios (1.125 – 1.5).
 * Each preset defines body + heading font families, base size,
 * and heading scale multiplier for consistent vertical rhythm.
 */

import type { FontFamily } from './types';

export interface TypographyPreset {
  id: string;
  name: string;
  description: string;
  fontFamily: FontFamily;
  headingFontFamily: FontFamily;
  baseFontSize: number;
  headingScale: number;
}

export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  {
    id: 'modern-sans',
    name: 'Modern Sans',
    description: 'Clean geometric sans-serif for contemporary stores',
    fontFamily: 'inter',
    headingFontFamily: 'inter',
    baseFontSize: 16,
    headingScale: 1.25,
  },
  {
    id: 'elegant-serif',
    name: 'Elegant Serif',
    description: 'Serif headings with sans-serif body for luxury brands',
    fontFamily: 'inter',
    headingFontFamily: 'playfair',
    baseFontSize: 16,
    headingScale: 1.333,
  },
  {
    id: 'bold-display',
    name: 'Bold Display',
    description: 'Strong display headings for maximum impact',
    fontFamily: 'roboto',
    headingFontFamily: 'montserrat',
    baseFontSize: 16,
    headingScale: 1.5,
  },
  {
    id: 'soft-rounded',
    name: 'Soft Rounded',
    description: 'Friendly rounded typeface for approachable brands',
    fontFamily: 'poppins',
    headingFontFamily: 'poppins',
    baseFontSize: 15,
    headingScale: 1.2,
  },
  {
    id: 'classic-editorial',
    name: 'Classic Editorial',
    description: 'Magazine-inspired serif throughout',
    fontFamily: 'playfair',
    headingFontFamily: 'playfair',
    baseFontSize: 17,
    headingScale: 1.333,
  },
  {
    id: 'developer-mono',
    name: 'Developer Mono',
    description: 'Technical aesthetic with monospace headings',
    fontFamily: 'geist',
    headingFontFamily: 'geist',
    baseFontSize: 15,
    headingScale: 1.125,
  },
];

export function getTypographyPresetById(
  id: string,
): TypographyPreset | undefined {
  return TYPOGRAPHY_PRESETS.find((p) => p.id === id);
}
