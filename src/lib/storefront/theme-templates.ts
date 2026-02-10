/**
 * Storefront Theme Templates
 * 
 * Predefined theme configurations for storefronts.
 * Each template defines colors, typography, layout, and default component styles.
 */

import type { ThemeTemplate, ThemeTemplateId } from './types';

/**
 * Modern Theme - Clean, minimal design with subtle colors
 */
const modernTheme: ThemeTemplate = {
  id: 'modern',
  name: 'Modern',
  description: 'Clean, minimal design with subtle colors and spacious layout',
  theme: {
    templateId: 'modern',
    colors: {
      primary: '#4F46E5',      // Indigo
      secondary: '#10B981',    // Emerald
      accent: '#F59E0B',       // Amber
      background: '#FFFFFF',
      foreground: '#111827',
      muted: '#F3F4F6',
    },
    typography: {
      fontFamily: 'geist',
      baseFontSize: 16,
      headingScale: 1.25,
    },
    layout: 'full-width',
    borderRadius: 'lg',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-blue-50 via-indigo-50 to-purple-50',
    alignment: 'center',
    minHeight: 'lg',
  },
  defaultProductCard: 'standard',
};

/**
 * Classic Theme - Traditional e-commerce with warm colors
 */
const classicTheme: ThemeTemplate = {
  id: 'classic',
  name: 'Classic',
  description: 'Traditional e-commerce style with warm, inviting colors',
  theme: {
    templateId: 'classic',
    colors: {
      primary: '#B91C1C',      // Red
      secondary: '#0369A1',    // Blue
      accent: '#D97706',       // Orange
      background: '#FFFBEB',   // Warm white
      foreground: '#1F2937',
      muted: '#FEF3C7',
    },
    typography: {
      fontFamily: 'roboto',
      headingFontFamily: 'playfair',
      baseFontSize: 16,
      headingScale: 1.333,
    },
    layout: 'boxed',
    borderRadius: 'sm',
  },
  defaultHero: {
    style: 'image',
    alignment: 'left',
    minHeight: 'md',
    overlayOpacity: 40,
  },
  defaultProductCard: 'detailed',
};

/**
 * Bold Theme - Vibrant colors with large typography
 */
const boldTheme: ThemeTemplate = {
  id: 'bold',
  name: 'Bold',
  description: 'Vibrant colors with large typography for maximum impact',
  theme: {
    templateId: 'bold',
    colors: {
      primary: '#DC2626',      // Bright Red
      secondary: '#7C3AED',    // Purple
      accent: '#FACC15',       // Yellow
      background: '#18181B',   // Dark
      foreground: '#FAFAFA',
      muted: '#27272A',
    },
    typography: {
      fontFamily: 'montserrat',
      baseFontSize: 18,
      headingScale: 1.5,
    },
    layout: 'full-width',
    borderRadius: 'none',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-red-600 via-purple-600 to-blue-600',
    alignment: 'center',
    minHeight: 'xl',
    overlayOpacity: 0,
  },
  defaultProductCard: 'overlay',
};

/**
 * Elegant Theme - Luxury, sophisticated aesthetic
 */
const elegantTheme: ThemeTemplate = {
  id: 'elegant',
  name: 'Elegant',
  description: 'Luxury, sophisticated design with refined typography',
  theme: {
    templateId: 'elegant',
    colors: {
      primary: '#1F2937',      // Dark gray
      secondary: '#B45309',    // Gold
      accent: '#059669',       // Teal
      background: '#FAFAF9',   // Off-white
      foreground: '#1C1917',
      muted: '#E7E5E4',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'playfair',
      baseFontSize: 15,
      headingScale: 1.25,
    },
    layout: 'centered',
    borderRadius: 'md',
  },
  defaultHero: {
    style: 'minimal',
    alignment: 'center',
    minHeight: 'sm',
    backgroundGradient: 'from-stone-100 to-stone-50',
  },
  defaultProductCard: 'minimal',
};

/**
 * Minimal Theme - Ultra-clean, whitespace-focused design (Apple store inspired)
 */
const minimalTheme: ThemeTemplate = {
  id: 'minimal',
  name: 'Minimal',
  description: 'Ultra-clean, whitespace-focused design with subtle elegance',
  theme: {
    templateId: 'minimal',
    colors: {
      primary: '#000000',      // Pure black
      secondary: '#6B7280',    // Gray
      accent: '#3B82F6',       // Blue
      background: '#FFFFFF',   // Pure white
      foreground: '#000000',
      muted: '#F9FAFB',
    },
    typography: {
      fontFamily: 'geist',
      baseFontSize: 16,
      headingScale: 1.125,
    },
    layout: 'centered',
    borderRadius: 'sm',
  },
  defaultHero: {
    style: 'minimal',
    alignment: 'center',
    minHeight: 'md',
    backgroundGradient: 'from-white to-gray-50',
  },
  defaultProductCard: 'minimal',
};

/**
 * Boutique Theme - Small business friendly with playful elements
 */
const boutiqueTheme: ThemeTemplate = {
  id: 'boutique',
  name: 'Boutique',
  description: 'Warm and inviting design perfect for small businesses',
  theme: {
    templateId: 'boutique',
    colors: {
      primary: '#EC4899',      // Pink
      secondary: '#8B5CF6',    // Purple
      accent: '#F59E0B',       // Amber
      background: '#FFFBF5',   // Warm cream
      foreground: '#1F2937',
      muted: '#FEF3E2',
    },
    typography: {
      fontFamily: 'poppins',
      headingFontFamily: 'poppins',
      baseFontSize: 16,
      headingScale: 1.333,
    },
    layout: 'full-width',
    borderRadius: 'xl',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-pink-50 via-purple-50 to-amber-50',
    alignment: 'center',
    minHeight: 'lg',
  },
  defaultProductCard: 'standard',
};

/**
 * All available theme templates
 */
export const themeTemplates: Record<ThemeTemplateId, ThemeTemplate> = {
  modern: modernTheme,
  classic: classicTheme,
  bold: boldTheme,
  elegant: elegantTheme,
  minimal: minimalTheme,
  boutique: boutiqueTheme,
};

/**
 * Get a theme template by ID
 */
export function getThemeTemplate(id: ThemeTemplateId): ThemeTemplate {
  return themeTemplates[id] || themeTemplates.modern;
}

/**
 * Get all available theme templates as an array
 */
export function getAllThemeTemplates(): ThemeTemplate[] {
  return Object.values(themeTemplates);
}

/**
 * Generate CSS variables from theme settings
 */
export function generateThemeCSSVariables(theme: ThemeTemplate['theme']): Record<string, string> {
  return {
    '--storefront-primary': theme.colors.primary,
    '--storefront-secondary': theme.colors.secondary,
    '--storefront-accent': theme.colors.accent,
    '--storefront-background': theme.colors.background,
    '--storefront-foreground': theme.colors.foreground,
    '--storefront-muted': theme.colors.muted,
    '--storefront-font-family': theme.typography.fontFamily,
    '--storefront-font-size-base': `${theme.typography.baseFontSize}px`,
    '--storefront-heading-scale': theme.typography.headingScale.toString(),
    '--storefront-border-radius': getBorderRadiusValue(theme.borderRadius),
  };
}

/**
 * Convert border radius setting to CSS value
 */
function getBorderRadiusValue(radius: ThemeTemplate['theme']['borderRadius']): string {
  const values: Record<typeof radius, string> = {
    'none': '0px',
    'sm': '4px',
    'md': '8px',
    'lg': '12px',
    'xl': '16px',
  };
  return values[radius] || '8px';
}

