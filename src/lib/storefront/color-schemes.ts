/**
 * Color Scheme Presets for Theme Editor
 *
 * Predefined color palettes inspired by modern design systems.
 * Each scheme provides a complete set of colors for immediate application.
 */

import type { ColorScheme, ThemeColors } from './types';

/**
 * Predefined color schemes
 * Following Web Content Accessibility Guidelines (WCAG) AA for contrast
 */
export const COLOR_SCHEMES: ColorScheme[] = [
  {
    id: 'modern-blue',
    name: 'Modern Blue',
    colors: {
      background: '#FFFFFF',
      foreground: '#1A1A1A',
      primary: '#3B82F6',
      secondary: '#8B5CF6',
      accent: '#10B981',
      muted: '#F3F4F6',
    },
  },
  {
    id: 'elegant-purple',
    name: 'Elegant Purple',
    colors: {
      background: '#FAFAFA',
      foreground: '#18181B',
      primary: '#7C3AED',
      secondary: '#DB2777',
      accent: '#F59E0B',
      muted: '#F4F4F5',
    },
  },
  {
    id: 'professional-slate',
    name: 'Professional Slate',
    colors: {
      background: '#FFFFFF',
      foreground: '#0F172A',
      primary: '#475569',
      secondary: '#64748B',
      accent: '#06B6D4',
      muted: '#F1F5F9',
    },
  },
  {
    id: 'vibrant-coral',
    name: 'Vibrant Coral',
    colors: {
      background: '#FFFFFF',
      foreground: '#1F2937',
      primary: '#F97316',
      secondary: '#EC4899',
      accent: '#14B8A6',
      muted: '#FEF3C7',
    },
  },
  {
    id: 'minimal-mono',
    name: 'Minimal Monochrome',
    colors: {
      background: '#FFFFFF',
      foreground: '#000000',
      primary: '#404040',
      secondary: '#737373',
      accent: '#171717',
      muted: '#F5F5F5',
    },
  },
  {
    id: 'dark-mode',
    name: 'Dark Mode',
    colors: {
      background: '#0A0A0A',
      foreground: '#FAFAFA',
      primary: '#60A5FA',
      secondary: '#A78BFA',
      accent: '#34D399',
      muted: '#1F1F1F',
    },
  },
  {
    id: 'nature-green',
    name: 'Nature Green',
    colors: {
      background: '#F9FAFB',
      foreground: '#1F2937',
      primary: '#10B981',
      secondary: '#059669',
      accent: '#84CC16',
      muted: '#ECFDF5',
    },
  },
  {
    id: 'luxury-gold',
    name: 'Luxury Gold',
    colors: {
      background: '#FFFBF5',
      foreground: '#1C1917',
      primary: '#D97706',
      secondary: '#B45309',
      accent: '#92400E',
      muted: '#FEF3C7',
    },
  },
];

/**
 * Get a color scheme by ID
 */
export function getColorScheme(id: string): ColorScheme | undefined {
  return COLOR_SCHEMES.find((scheme) => scheme.id === id);
}

/**
 * Apply a color scheme to theme colors
 */
export function applyColorScheme(
  scheme: ColorScheme,
  currentColors: ThemeColors,
): ThemeColors {
  return {
    ...currentColors,
    ...scheme.colors,
  };
}

/**
 * Color categories for organized display
 */
export const COLOR_CATEGORIES = [
  {
    id: 'modern',
    name: 'Modern',
    schemes: ['modern-blue', 'professional-slate', 'minimal-mono'],
  },
  {
    id: 'vibrant',
    name: 'Vibrant',
    schemes: ['vibrant-coral', 'elegant-purple', 'nature-green'],
  },
  {
    id: 'luxury',
    name: 'Luxury',
    schemes: ['luxury-gold', 'dark-mode'],
  },
] as const;
