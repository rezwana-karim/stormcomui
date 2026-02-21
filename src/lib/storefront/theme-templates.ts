/**
 * Storefront Theme Templates
 * 
 * Predefined theme configurations for storefronts.
 * Each template defines colors, typography, layout, and default component styles.
 */

import type { ThemeTemplate, ThemeTemplateId, IndustryCategory } from './types';

/**
 * Modern Theme - Clean, minimal design with subtle colors
 */
const modernTheme: ThemeTemplate = {
  id: 'modern',
  name: 'Modern',
  description: 'Clean, minimal design with subtle colors and spacious layout',
  industry: 'general',
  tags: ['clean', 'minimal', 'versatile'],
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
  industry: 'general',
  tags: ['traditional', 'warm', 'inviting'],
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
  industry: 'general',
  tags: ['vibrant', 'dark', 'high-contrast'],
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
  industry: 'general',
  tags: ['luxury', 'sophisticated', 'premium'],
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
  industry: 'general',
  tags: ['ultra-clean', 'whitespace', 'apple-inspired'],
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
  industry: 'general',
  tags: ['warm', 'playful', 'small-business'],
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

// ─── Industry Theme Packs ──────────────────────────────────────────

const foodTheme: ThemeTemplate = {
  id: 'food',
  name: 'Food & Restaurant',
  description: 'Appetising design for restaurants, bakeries, and food delivery',
  industry: 'food',
  tags: ['restaurant', 'bakery', 'food-delivery', 'warm'],
  theme: {
    templateId: 'food',
    colors: {
      primary: '#D97706',
      secondary: '#B91C1C',
      accent: '#16A34A',
      background: '#FFFBEB',
      foreground: '#1C1917',
      muted: '#FEF3C7',
    },
    typography: {
      fontFamily: 'poppins',
      headingFontFamily: 'playfair',
      baseFontSize: 16,
      headingScale: 1.333,
    },
    layout: 'full-width',
    borderRadius: 'lg',
  },
  defaultHero: {
    style: 'image',
    alignment: 'center',
    minHeight: 'lg',
    overlayOpacity: 40,
  },
  defaultProductCard: 'standard',
};

const fashionTheme: ThemeTemplate = {
  id: 'fashion',
  name: 'Fashion & Clothing',
  description: 'Stylish, editorial design for apparel and accessories',
  industry: 'fashion',
  tags: ['apparel', 'editorial', 'lookbook', 'stylish'],
  theme: {
    templateId: 'fashion',
    colors: {
      primary: '#18181B',
      secondary: '#A1A1AA',
      accent: '#E11D48',
      background: '#FFFFFF',
      foreground: '#09090B',
      muted: '#F4F4F5',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'montserrat',
      baseFontSize: 15,
      headingScale: 1.25,
    },
    layout: 'full-width',
    borderRadius: 'sm',
  },
  defaultHero: {
    style: 'image',
    alignment: 'center',
    minHeight: 'xl',
    overlayOpacity: 20,
  },
  defaultProductCard: 'overlay',
};

const electronicsTheme: ThemeTemplate = {
  id: 'electronics',
  name: 'Electronics & Tech',
  description: 'Sleek, modern design for gadgets, software, and tech products',
  industry: 'technology',
  tags: ['gadgets', 'software', 'tech', 'sleek'],
  theme: {
    templateId: 'electronics',
    colors: {
      primary: '#2563EB',
      secondary: '#0EA5E9',
      accent: '#8B5CF6',
      background: '#0F172A',
      foreground: '#F8FAFC',
      muted: '#1E293B',
    },
    typography: {
      fontFamily: 'geist',
      baseFontSize: 16,
      headingScale: 1.25,
    },
    layout: 'full-width',
    borderRadius: 'md',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-slate-900 via-blue-950 to-slate-900',
    alignment: 'center',
    minHeight: 'lg',
    overlayOpacity: 0,
  },
  defaultProductCard: 'detailed',
};

const wellnessTheme: ThemeTemplate = {
  id: 'wellness',
  name: 'Health & Wellness',
  description: 'Calming, nature-inspired design for health and wellness products',
  industry: 'health',
  tags: ['health', 'organic', 'natural', 'calming'],
  theme: {
    templateId: 'wellness',
    colors: {
      primary: '#059669',
      secondary: '#0D9488',
      accent: '#D97706',
      background: '#F0FDF4',
      foreground: '#14532D',
      muted: '#DCFCE7',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'poppins',
      baseFontSize: 16,
      headingScale: 1.25,
    },
    layout: 'centered',
    borderRadius: 'xl',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-green-50 via-emerald-50 to-teal-50',
    alignment: 'center',
    minHeight: 'md',
  },
  defaultProductCard: 'standard',
};

const furnitureTheme: ThemeTemplate = {
  id: 'furniture',
  name: 'Home & Furniture',
  description: 'Warm, earthy design for home décor and furniture stores',
  industry: 'home',
  tags: ['home-decor', 'furniture', 'earthy', 'warm'],
  theme: {
    templateId: 'furniture',
    colors: {
      primary: '#78350F',
      secondary: '#92400E',
      accent: '#0D9488',
      background: '#FEFCE8',
      foreground: '#1C1917',
      muted: '#F5F5DC',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'playfair',
      baseFontSize: 16,
      headingScale: 1.333,
    },
    layout: 'full-width',
    borderRadius: 'md',
  },
  defaultHero: {
    style: 'image',
    alignment: 'left',
    minHeight: 'lg',
    overlayOpacity: 30,
  },
  defaultProductCard: 'detailed',
};

const sportsTheme: ThemeTemplate = {
  id: 'sports',
  name: 'Sports & Fitness',
  description: 'Energetic, high-contrast design for athletic and outdoor gear',
  industry: 'sports',
  tags: ['athletic', 'outdoor', 'energetic', 'high-contrast'],
  theme: {
    templateId: 'sports',
    colors: {
      primary: '#EA580C',
      secondary: '#16A34A',
      accent: '#FACC15',
      background: '#18181B',
      foreground: '#FAFAFA',
      muted: '#27272A',
    },
    typography: {
      fontFamily: 'montserrat',
      baseFontSize: 16,
      headingScale: 1.5,
    },
    layout: 'full-width',
    borderRadius: 'sm',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-orange-600 via-zinc-900 to-green-700',
    alignment: 'center',
    minHeight: 'xl',
    overlayOpacity: 0,
  },
  defaultProductCard: 'overlay',
};

const beautyTheme: ThemeTemplate = {
  id: 'beauty',
  name: 'Beauty & Cosmetics',
  description: 'Soft, pastel design for beauty, skincare, and cosmetics brands',
  industry: 'beauty',
  tags: ['skincare', 'cosmetics', 'pastel', 'soft'],
  theme: {
    templateId: 'beauty',
    colors: {
      primary: '#DB2777',
      secondary: '#A855F7',
      accent: '#F59E0B',
      background: '#FDF2F8',
      foreground: '#1F2937',
      muted: '#FCE7F3',
    },
    typography: {
      fontFamily: 'poppins',
      headingFontFamily: 'playfair',
      baseFontSize: 15,
      headingScale: 1.25,
    },
    layout: 'centered',
    borderRadius: 'xl',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-pink-50 via-fuchsia-50 to-purple-50',
    alignment: 'center',
    minHeight: 'lg',
  },
  defaultProductCard: 'minimal',
};

const bookshopTheme: ThemeTemplate = {
  id: 'bookshop',
  name: 'Books & Education',
  description: 'Scholarly, readable design for bookstores and educational content',
  industry: 'education',
  tags: ['books', 'education', 'scholarly', 'readable'],
  theme: {
    templateId: 'bookshop',
    colors: {
      primary: '#7C3AED',
      secondary: '#1D4ED8',
      accent: '#DC2626',
      background: '#FAF5FF',
      foreground: '#1E1B4B',
      muted: '#EDE9FE',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'playfair',
      baseFontSize: 16,
      headingScale: 1.25,
    },
    layout: 'boxed',
    borderRadius: 'md',
  },
  defaultHero: {
    style: 'minimal',
    alignment: 'center',
    minHeight: 'md',
    backgroundGradient: 'from-violet-50 to-indigo-50',
  },
  defaultProductCard: 'detailed',
};

const ecommerceTheme: ThemeTemplate = {
  id: 'ecommerce',
  name: 'E-commerce General',
  description: 'Versatile, conversion-focused design for general online stores',
  industry: 'general',
  tags: ['e-commerce', 'general', 'versatile', 'professional', 'conversion'],
  theme: {
    templateId: 'ecommerce',
    colors: {
      primary: '#2563EB',
      secondary: '#059669',
      accent: '#F59E0B',
      background: '#FFFFFF',
      foreground: '#111827',
      muted: '#F3F4F6',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'montserrat',
      baseFontSize: 16,
      headingScale: 1.25,
    },
    layout: 'full-width',
    borderRadius: 'md',
  },
  defaultHero: {
    style: 'gradient',
    alignment: 'center',
    minHeight: 'md',
  },
  defaultProductCard: 'standard',
};

// ═══════════════════════════════════════════════════════════════════════
// v2 Category-Led Themes (modern, accessible, dark-mode-ready)
// ═══════════════════════════════════════════════════════════════════════

const electronicsNeoTheme: ThemeTemplate = {
  id: 'electronics-neo',
  name: 'Electronics Neo',
  description: 'Sleek, tech-forward design with high contrast and sharp edges for gadgets and electronics',
  industry: 'technology',
  tags: ['tech', 'modern', 'sharp', 'dark', 'v2'],
  theme: {
    templateId: 'electronics-neo',
    colors: {
      primary: '#3B82F6',
      secondary: '#06B6D4',
      accent: '#F59E0B',
      background: '#0F172A',
      foreground: '#F1F5F9',
      muted: '#1E293B',
    },
    typography: {
      fontFamily: 'geist',
      headingFontFamily: 'montserrat',
      baseFontSize: 16,
      headingScale: 1.333,
    },
    layout: 'full-width',
    borderRadius: 'sm',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-slate-900 via-blue-950 to-cyan-950',
    alignment: 'left',
    minHeight: 'xl',
    overlayOpacity: 0,
  },
  defaultProductCard: 'overlay',
};

const fashionEditorialTheme: ThemeTemplate = {
  id: 'fashion-editorial',
  name: 'Fashion Editorial',
  description: 'Editorial typography meets high-fashion imagery for apparel and lifestyle brands',
  industry: 'fashion',
  tags: ['editorial', 'luxury', 'typography', 'fashion', 'v2'],
  theme: {
    templateId: 'fashion-editorial',
    colors: {
      primary: '#1C1917',
      secondary: '#A16207',
      accent: '#DC2626',
      background: '#FAFAF9',
      foreground: '#1C1917',
      muted: '#F5F5F4',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'playfair',
      baseFontSize: 16,
      headingScale: 1.5,
    },
    layout: 'full-width',
    borderRadius: 'none',
  },
  defaultHero: {
    style: 'image',
    alignment: 'center',
    minHeight: 'xl',
    overlayOpacity: 20,
  },
  defaultProductCard: 'minimal',
};

const beautyLuxeTheme: ThemeTemplate = {
  id: 'beauty-luxe',
  name: 'Beauty Luxe',
  description: 'Sophisticated, luxe aesthetic with soft gradients for beauty and skincare',
  industry: 'beauty',
  tags: ['luxury', 'beauty', 'soft', 'elegant', 'v2'],
  theme: {
    templateId: 'beauty-luxe',
    colors: {
      primary: '#BE185D',
      secondary: '#7C3AED',
      accent: '#D97706',
      background: '#FFFBFE',
      foreground: '#1C1917',
      muted: '#FDF2F8',
    },
    typography: {
      fontFamily: 'poppins',
      headingFontFamily: 'playfair',
      baseFontSize: 15,
      headingScale: 1.333,
    },
    layout: 'centered',
    borderRadius: 'xl',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-pink-50 via-rose-50 to-fuchsia-50',
    alignment: 'center',
    minHeight: 'lg',
    overlayOpacity: 0,
  },
  defaultProductCard: 'minimal',
};

const foodFreshTheme: ThemeTemplate = {
  id: 'food-fresh',
  name: 'Food Fresh',
  description: 'Warm, appetizing design with organic shapes for food, bakeries, and restaurants',
  industry: 'food',
  tags: ['food', 'organic', 'warm', 'appetizing', 'v2'],
  theme: {
    templateId: 'food-fresh',
    colors: {
      primary: '#059669',
      secondary: '#EA580C',
      accent: '#F59E0B',
      background: '#FEFCE8',
      foreground: '#1C1917',
      muted: '#ECFCCB',
    },
    typography: {
      fontFamily: 'poppins',
      headingFontFamily: 'montserrat',
      baseFontSize: 16,
      headingScale: 1.25,
    },
    layout: 'full-width',
    borderRadius: 'lg',
  },
  defaultHero: {
    style: 'image',
    alignment: 'center',
    minHeight: 'lg',
    overlayOpacity: 25,
  },
  defaultProductCard: 'detailed',
};

const furnitureScandiTheme: ThemeTemplate = {
  id: 'furniture-scandi',
  name: 'Furniture Scandi',
  description: 'Scandinavian-inspired minimalism with warm neutrals for furniture and home goods',
  industry: 'home',
  tags: ['scandinavian', 'minimal', 'warm', 'furniture', 'v2'],
  theme: {
    templateId: 'furniture-scandi',
    colors: {
      primary: '#78716C',
      secondary: '#A3A3A3',
      accent: '#D97706',
      background: '#FAF9F7',
      foreground: '#292524',
      muted: '#F5F5F4',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'montserrat',
      baseFontSize: 16,
      headingScale: 1.25,
    },
    layout: 'boxed',
    borderRadius: 'md',
  },
  defaultHero: {
    style: 'image',
    alignment: 'left',
    minHeight: 'lg',
    overlayOpacity: 15,
  },
  defaultProductCard: 'standard',
};

const wellnessCalmTheme: ThemeTemplate = {
  id: 'wellness-calm',
  name: 'Wellness Calm',
  description: 'Serene, calming palette with gentle motion and organic feel for wellness and fitness',
  industry: 'health',
  tags: ['wellness', 'calm', 'organic', 'serene', 'v2'],
  theme: {
    templateId: 'wellness-calm',
    colors: {
      primary: '#0D9488',
      secondary: '#8B5CF6',
      accent: '#F97316',
      background: '#F0FDFA',
      foreground: '#134E4A',
      muted: '#CCFBF1',
    },
    typography: {
      fontFamily: 'poppins',
      headingFontFamily: 'playfair',
      baseFontSize: 16,
      headingScale: 1.333,
    },
    layout: 'centered',
    borderRadius: 'lg',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-teal-50 via-emerald-50 to-green-50',
    alignment: 'center',
    minHeight: 'lg',
    overlayOpacity: 0,
  },
  defaultProductCard: 'standard',
};

// ═══════════════════════════════════════════════════════════════════════
// v3 Unique Industry Themes (2026-02)
// New industry verticals based on modern e-commerce research
// ═══════════════════════════════════════════════════════════════════════

/**
 * Sustainable Earth Theme - Eco-conscious, natural design
 * Inspired by: Allbirds, Thesus, Satya Organic
 */
const sustainableEarthTheme: ThemeTemplate = {
  id: 'sustainable-earth',
  name: 'Sustainable Earth',
  description: 'Earthy, eco-conscious design for sustainable and ethical brands',
  industry: 'sustainable',
  tags: ['eco-friendly', 'organic', 'natural', 'earth', 'v3'],
  theme: {
    templateId: 'sustainable-earth',
    colors: {
      primary: '#059669',
      secondary: '#78716C',
      accent: '#D97706',
      background: '#F5F5F0',
      foreground: '#292524',
      muted: '#E7E5DF',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'playfair',
      baseFontSize: 16,
      headingScale: 1.25,
    },
    layout: 'centered',
    borderRadius: 'md',
  },
  defaultHero: {
    style: 'image',
    alignment: 'center',
    minHeight: 'lg',
    overlayOpacity: 20,
  },
  defaultProductCard: 'standard',
};

/**
 * Luxury Noir Theme - Premium dark aesthetic
 * Inspired by: Hardgraft, MVMT, high-end boutiques
 */
const luxuryNoirTheme: ThemeTemplate = {
  id: 'luxury-noir',
  name: 'Luxury Noir',
  description: 'Premium dark aesthetic for high-end and luxury products',
  industry: 'luxury',
  tags: ['premium', 'dark', 'sophisticated', 'elegant', 'v3'],
  theme: {
    templateId: 'luxury-noir',
    colors: {
      primary: '#C9A962',
      secondary: '#A3A3A3',
      accent: '#C9A962',
      background: '#0A0A0A',
      foreground: '#FAFAFA',
      muted: '#1C1C1C',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'playfair',
      baseFontSize: 15,
      headingScale: 1.333,
    },
    layout: 'full-width',
    borderRadius: 'none',
  },
  defaultHero: {
    style: 'image',
    alignment: 'center',
    minHeight: 'xl',
    overlayOpacity: 30,
  },
  defaultProductCard: 'overlay',
};

/**
 * Kids Playful Theme - Bright, fun, safety-focused
 * Inspired by: Tiny Organics, Partake Foods, children's brands
 */
const kidsPlayfulTheme: ThemeTemplate = {
  id: 'kids-playful',
  name: 'Kids Playful',
  description: 'Bright, fun design for children\'s products and family-friendly brands',
  industry: 'kids',
  tags: ['colorful', 'playful', 'fun', 'family', 'v3'],
  theme: {
    templateId: 'kids-playful',
    colors: {
      primary: '#2563EB',
      secondary: '#EC4899',
      accent: '#FACC15',
      background: '#FFFBEB',
      foreground: '#1E3A5F',
      muted: '#FEF3C7',
    },
    typography: {
      fontFamily: 'poppins',
      headingFontFamily: 'poppins',
      baseFontSize: 17,
      headingScale: 1.333,
    },
    layout: 'full-width',
    borderRadius: 'xl',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-blue-100 via-pink-100 to-yellow-100',
    alignment: 'center',
    minHeight: 'lg',
    overlayOpacity: 0,
  },
  defaultProductCard: 'standard',
};

/**
 * Pets Friendly Theme - Playful, warm design for pet products
 * Inspired by: Finn, Welly, pet brands with friendly aesthetics
 */
const petsFriendlyTheme: ThemeTemplate = {
  id: 'pets-friendly',
  name: 'Pets Friendly',
  description: 'Playful, warm design for pet supplies and animal lovers',
  industry: 'pets',
  tags: ['pets', 'animals', 'warm', 'friendly', 'v3'],
  theme: {
    templateId: 'pets-friendly',
    colors: {
      primary: '#D97706',
      secondary: '#0D9488',
      accent: '#EC4899',
      background: '#FEF7F0',
      foreground: '#292524',
      muted: '#FDE8D8',
    },
    typography: {
      fontFamily: 'poppins',
      headingFontFamily: 'montserrat',
      baseFontSize: 16,
      headingScale: 1.25,
    },
    layout: 'full-width',
    borderRadius: 'lg',
  },
  defaultHero: {
    style: 'image',
    alignment: 'center',
    minHeight: 'lg',
    overlayOpacity: 15,
  },
  defaultProductCard: 'detailed',
};

/**
 * Automotive Bold Theme - Technical, masculine design
 * Inspired by: Auto parts stores, vehicle accessories, Meyers Manx
 */
const automotiveBoldTheme: ThemeTemplate = {
  id: 'automotive-bold',
  name: 'Automotive Bold',
  description: 'Technical, bold design for automotive parts and vehicle accessories',
  industry: 'automotive',
  tags: ['automotive', 'technical', 'bold', 'industrial', 'v3'],
  theme: {
    templateId: 'automotive-bold',
    colors: {
      primary: '#DC2626',
      secondary: '#3B82F6',
      accent: '#FACC15',
      background: '#18181B',
      foreground: '#F4F4F5',
      muted: '#27272A',
    },
    typography: {
      fontFamily: 'montserrat',
      headingFontFamily: 'montserrat',
      baseFontSize: 16,
      headingScale: 1.5,
    },
    layout: 'full-width',
    borderRadius: 'sm',
  },
  defaultHero: {
    style: 'gradient',
    backgroundGradient: 'from-zinc-900 via-red-950 to-zinc-900',
    alignment: 'left',
    minHeight: 'xl',
    overlayOpacity: 0,
  },
  defaultProductCard: 'overlay',
};

/**
 * Artisan Craft Theme - Handmade, warm, nostalgic design
 * Inspired by: Fred Jourdain, Almond Surfboards, maker brands
 */
const artisanCraftTheme: ThemeTemplate = {
  id: 'artisan-craft',
  name: 'Artisan Craft',
  description: 'Warm, nostalgic design for handmade goods and artisan products',
  industry: 'artisan',
  tags: ['handmade', 'craft', 'vintage', 'artisan', 'v3'],
  theme: {
    templateId: 'artisan-craft',
    colors: {
      primary: '#92400E',
      secondary: '#0D9488',
      accent: '#DC2626',
      background: '#FFFBF5',
      foreground: '#1C1917',
      muted: '#F5EBE0',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'playfair',
      baseFontSize: 16,
      headingScale: 1.333,
    },
    layout: 'boxed',
    borderRadius: 'md',
  },
  defaultHero: {
    style: 'image',
    alignment: 'center',
    minHeight: 'lg',
    overlayOpacity: 25,
  },
  defaultProductCard: 'detailed',
};

// ─────────────────────────────────────────────────────────────────────────
// v4 prebuilt themes – light + dark palettes
// ─────────────────────────────────────────────────────────────────────────

/**
 * Dapper Divine – Warm luxury feel
 *
 * Think: polished leather, brass accents, muted ivory tones.
 * Headings use Cormorant Garamond for editorial gravitas.
 *
 * Exact palette derived from CodeStorm-Hub/dapper-divine-design:
 *   Light  — HSL(40 20% 98%) bg, HSL(20 10% 10%) fg, HSL(32 45% 65%) accent
 *   Dark   — HSL(20 10% 8%)  bg, HSL(40 20% 95%) fg, HSL(32 45% 55%) accent
 *   Typography — Cormorant Garamond headings + Inter body, --radius 0.25rem
 */
const dapperDivineTheme: ThemeTemplate = {
  id: 'dapper-divine',
  name: 'Dapper Divine',
  description: 'Warm luxury palette with earthy ivory tones, brass accents, and editorial serif headings. Ideal for premium fashion, accessories, and lifestyle brands.',
  industry: 'luxury',
  tags: ['luxury', 'warm', 'editorial', 'serif', 'dark-mode'],
  theme: {
    templateId: 'dapper-divine',
    colors: {
      primary:    '#221E1C',
      secondary:  '#F1ECE4',
      accent:     '#CEA87E',
      background: '#FBFAF9',
      foreground: '#1C1917',
      muted:      '#E9E6E2',
    },
    colorsDark: {
      primary:    '#F5F3F0',
      secondary:  '#322D2A',
      accent:     '#C09059',
      background: '#161412',
      foreground: '#F5F3F0',
      muted:      '#37322F',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'cormorant',
      baseFontSize: 16,
      headingScale: 1.333,
    },
    layout: 'boxed',
    borderRadius: 'sm',
    customCSS: [
      '/* Dapper Divine — Luxury Menswear */',
      '@import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Inter:wght@300;400;500;600&display=swap");',
      '',
      '/* Editorial serif headings */',
      '[data-storefront-root] h1,',
      '[data-storefront-root] h2,',
      '[data-storefront-root] h3,',
      '[data-storefront-root] h4 {',
      '  font-family: "Cormorant Garamond", Georgia, serif;',
      '  font-weight: 500;',
      '  letter-spacing: -0.02em;',
      '}',
      '',
      '/* Uppercase tracking for navigation & buttons */',
      '[data-storefront-root] nav a,',
      '[data-storefront-root] nav button {',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.05em;',
      '  font-size: 0.875rem;',
      '}',
      '',
      '/* Subtle nav link underline animation */',
      '[data-storefront-root] nav a {',
      '  position: relative;',
      '}',
      '[data-storefront-root] nav a::after {',
      '  content: "";',
      '  position: absolute;',
      '  bottom: -2px;',
      '  left: 0;',
      '  width: 0;',
      '  height: 1px;',
      '  background: currentColor;',
      '  transition: width 0.3s ease;',
      '}',
      '[data-storefront-root] nav a:hover::after {',
      '  width: 100%;',
      '}',
      '',
      '/* Refined product card hover */',
      '[data-storefront-root] .product-card img {',
      '  transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '[data-storefront-root] .product-card:hover img {',
      '  transform: scale(1.05);',
      '}',
      '[data-storefront-root] .product-card:hover {',
      '  box-shadow: 0 4px 20px -4px rgba(28, 25, 23, 0.08);',
      '}',
    ].join('\n'),
  },
  defaultHero: {
    style: 'image',
    alignment: 'left',
    minHeight: 'xl',
    overlayOpacity: 60,
  },
  defaultProductCard: 'overlay',
};

/**
 * Aura Style – Monochrome chic with a vivid orange accent
 *
 * Think: Scandinavian fashion houses, crisp white spaces, bold pops of colour.
 * System-default sans-serif typography with sharp zero-radius edges.
 *
 * Exact palette derived from CodeStorm-Hub/aura-style-co:
 *   Light  — HSL(0 0% 98%) bg, HSL(0 0% 10%) fg, HSL(14 85% 62%) accent
 *   Dark   — HSL(0 0% 10%) bg, HSL(0 0% 98%) fg, HSL(14 85% 62%) accent
 *   Typography — System sans-serif (no custom heading font), --radius 0rem
 */
const auraStyleTheme: ThemeTemplate = {
  id: 'aura-style',
  name: 'Aura Style',
  description: 'High-contrast monochrome palette punctuated by a vivid orange accent. Perfect for contemporary fashion, streetwear, and lifestyle stores.',
  industry: 'fashion',
  tags: ['monochrome', 'bold-accent', 'contemporary', 'sans-serif', 'dark-mode'],
  theme: {
    templateId: 'aura-style',
    colors: {
      primary:    '#1A1A1A',
      secondary:  '#F5F5F5',
      accent:     '#F0724C',
      background: '#FAFAFA',
      foreground: '#1A1A1A',
      muted:      '#F5F5F5',
    },
    colorsDark: {
      primary:    '#FAFAFA',
      secondary:  '#262626',
      accent:     '#F0724C',
      background: '#1A1A1A',
      foreground: '#FAFAFA',
      muted:      '#262626',
    },
    typography: {
      fontFamily: 'inter',
      headingFontFamily: 'inter',
      baseFontSize: 16,
      headingScale: 1.25,
    },
    layout: 'full-width',
    borderRadius: 'none',
    customCSS: [
      '/* Aura Style — Contemporary Fashion */',
      '',
      '/* Sharp edges everywhere (reinforce zero radius) */',
      '[data-storefront-root] button,',
      '[data-storefront-root] input,',
      '[data-storefront-root] [role="button"],',
      '[data-storefront-root] .card {',
      '  border-radius: 0 !important;',
      '}',
      '',
      '/* Uppercase tracked navigation */',
      '[data-storefront-root] nav a,',
      '[data-storefront-root] nav button {',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.05em;',
      '  font-size: 0.875rem;',
      '}',
      '',
      '/* Bold tight headings */',
      '[data-storefront-root] h1,',
      '[data-storefront-root] h2,',
      '[data-storefront-root] h3 {',
      '  font-weight: 700;',
      '  letter-spacing: -0.02em;',
      '}',
      '',
      '/* Crisp product card hover */',
      '[data-storefront-root] .product-card img {',
      '  transition: transform 0.5s ease;',
      '}',
      '[data-storefront-root] .product-card:hover img {',
      '  transform: scale(1.05);',
      '}',
      '',
      '/* Uppercase small buttons */',
      '[data-storefront-root] button,',
      '[data-storefront-root] [role="button"] {',
      '  letter-spacing: 0.1em;',
      '  text-transform: uppercase;',
      '  font-size: 0.8125rem;',
      '}',
    ].join('\n'),
  },
  defaultHero: {
    style: 'image',
    alignment: 'center',
    minHeight: 'xl',
    overlayOpacity: 35,
  },
  defaultProductCard: 'minimal',
};

/**
 * All available theme templates
 */
export const themeTemplates: Record<ThemeTemplateId, ThemeTemplate> = {
  // Legacy themes
  modern: modernTheme,
  classic: classicTheme,
  bold: boldTheme,
  elegant: elegantTheme,
  minimal: minimalTheme,
  boutique: boutiqueTheme,
  food: foodTheme,
  fashion: fashionTheme,
  electronics: electronicsTheme,
  wellness: wellnessTheme,
  furniture: furnitureTheme,
  sports: sportsTheme,
  beauty: beautyTheme,
  bookshop: bookshopTheme,
  ecommerce: ecommerceTheme,
  // v2 category-led themes
  'electronics-neo': electronicsNeoTheme,
  'fashion-editorial': fashionEditorialTheme,
  'beauty-luxe': beautyLuxeTheme,
  'food-fresh': foodFreshTheme,
  'furniture-scandi': furnitureScandiTheme,
  'wellness-calm': wellnessCalmTheme,
  // v3 unique industry themes (2026-02)
  'sustainable-earth': sustainableEarthTheme,
  'luxury-noir': luxuryNoirTheme,
  'kids-playful': kidsPlayfulTheme,
  'pets-friendly': petsFriendlyTheme,
  'automotive-bold': automotiveBoldTheme,
  'artisan-craft': artisanCraftTheme,
  // v4 prebuilt themes (light + dark palettes)
  'dapper-divine': dapperDivineTheme,
  'aura-style': auraStyleTheme,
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
 * Filter templates by industry category
 */
export function getTemplatesByIndustry(industry: IndustryCategory): ThemeTemplate[] {
  return Object.values(themeTemplates).filter((t) => t.industry === industry);
}

/**
 * Distinct industry categories present in the template registry
 */
export function getAvailableIndustries(): IndustryCategory[] {
  const set = new Set<IndustryCategory>();
  for (const t of Object.values(themeTemplates)) set.add(t.industry);
  return Array.from(set);
}

/** v2 template IDs for distinguishing modern themes from legacy */
export const V2_TEMPLATE_IDS: ReadonlySet<ThemeTemplateId> = new Set([
  'electronics-neo',
  'fashion-editorial',
  'beauty-luxe',
  'food-fresh',
  'furniture-scandi',
  'wellness-calm',
]);

export function isV2Template(id: ThemeTemplateId): boolean {
  return V2_TEMPLATE_IDS.has(id);
}

/** v4 template IDs – prebuilt themes with dark palettes */
export const V4_TEMPLATE_IDS: ReadonlySet<ThemeTemplateId> = new Set([
  'dapper-divine',
  'aura-style',
]);

export function isV4Template(id: ThemeTemplateId): boolean {
  return V4_TEMPLATE_IDS.has(id);
}

/** Get only v4 (dark-palette-enabled) templates */
export function getV4Templates(): ThemeTemplate[] {
  return Object.values(themeTemplates).filter((t) => V4_TEMPLATE_IDS.has(t.id));
}

/** Check whether a template ships with a dark palette */
export function hasDarkPalette(id: ThemeTemplateId): boolean {
  const tpl = themeTemplates[id];
  return !!tpl?.theme.colorsDark;
}

/** Get only v2 templates */
export function getV2Templates(): ThemeTemplate[] {
  return Object.values(themeTemplates).filter((t) => V2_TEMPLATE_IDS.has(t.id));
}

/** Get only legacy (v1) templates */
export function getLegacyTemplates(): ThemeTemplate[] {
  return Object.values(themeTemplates).filter((t) => !V2_TEMPLATE_IDS.has(t.id));
}

/**
 * Generate CSS custom property map from theme settings.
 *
 * Uses the same `--primary` / `--color-primary` dual-token scheme
 * consumed by Tailwind v4 and shadcn-ui, matching theme-css.ts.
 *
 * @deprecated Prefer importing `generateThemeStyleTag` from `theme-css.ts`
 * for server-side rendering. This utility is kept for programmatic access
 * to the token map (e.g. preview bridge, storybook).
 */
export function generateThemeCSSVariables(
  theme: ThemeTemplate['theme'],
): Record<string, string> {
  const vars: Record<string, string> = {
    '--primary': theme.colors.primary,
    '--color-primary': theme.colors.primary,
    '--secondary': theme.colors.secondary,
    '--color-secondary': theme.colors.secondary,
    '--accent': theme.colors.accent,
    '--color-accent': theme.colors.accent,
    '--background': theme.colors.background,
    '--color-background': theme.colors.background,
    '--foreground': theme.colors.foreground,
    '--color-foreground': theme.colors.foreground,
    '--muted': theme.colors.muted,
    '--color-muted': theme.colors.muted,
    '--storefront-font-family': fontFamilyMap[theme.typography.fontFamily] ?? theme.typography.fontFamily,
    '--storefront-font-size-base': `${theme.typography.baseFontSize}px`,
    '--storefront-heading-scale': theme.typography.headingScale.toString(),
    '--radius': getBorderRadiusValue(theme.borderRadius),
  };

  if (theme.typography.headingFontFamily) {
    vars['--storefront-heading-font-family'] =
      fontFamilyMap[theme.typography.headingFontFamily] ?? theme.typography.headingFontFamily;
  }

  return vars;
}

const fontFamilyMap: Record<string, string> = {
  inter: '"Inter", system-ui, sans-serif',
  geist: 'var(--font-geist-sans, "Geist"), system-ui, sans-serif',
  roboto: '"Roboto", system-ui, sans-serif',
  poppins: '"Poppins", system-ui, sans-serif',
  playfair: '"Playfair Display", Georgia, serif',
  montserrat: '"Montserrat", system-ui, sans-serif',
  cormorant: '"Cormorant Garamond", Georgia, serif',
};

function getBorderRadiusValue(
  radius: ThemeTemplate['theme']['borderRadius'],
): string {
  const values: Record<typeof radius, string> = {
    none: '0',
    sm: '0.25rem',
    md: '0.5rem',
    lg: '0.625rem',
    xl: '1rem',
  };
  return values[radius] || '0.5rem';
}

