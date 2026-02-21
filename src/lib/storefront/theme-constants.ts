/**
 * Shared theme constants
 *
 * Isomorphic (server + client) constants used by both `theme-css.ts`
 * (server-side CSS generation) and `preview-bridge.tsx` (client-side
 * live preview). Keeping them here avoids duplication and drift.
 */

import type { FontFamily } from './types';

export const FONT_MAP: Record<FontFamily, string> = {
  inter: '"Inter", system-ui, sans-serif',
  geist: 'var(--font-geist-sans), system-ui, sans-serif',
  roboto: '"Roboto", system-ui, sans-serif',
  poppins: '"Poppins", system-ui, sans-serif',
  playfair: '"Playfair Display", Georgia, serif',
  montserrat: '"Montserrat", system-ui, sans-serif',
  cormorant: '"Cormorant Garamond", Georgia, serif',
};

export const RADIUS_MAP: Record<string, string> = {
  none: '0',
  sm: '0.25rem',
  md: '0.5rem',
  lg: '0.625rem',
  xl: '1rem',
};

/**
 * Derive a high-contrast foreground color from a hex background.
 * Uses relative luminance (ITU-R BT.601) to pick white or near-black.
 */
export function getContrastForeground(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#020617' : '#fafafa';
}
