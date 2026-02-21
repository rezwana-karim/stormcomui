/**
 * Storefront Configuration Defaults
 * 
 * Default values for storefront configuration.
 * Used when creating a new store or resetting settings.
 */

import type { StorefrontConfig, TrustBadge, DiscountBanner, NewsletterSection, TestimonialsSection, BrandsSection, Testimonial, ColorScheme, SectionId, ContentSection, CurrencyConfig, NewArrivalsSection, BestSellersSection } from './types';
import { getThemeTemplate } from './theme-templates';
import { createId } from '@paralleldrive/cuid2';

/**
 * Default section ordering for storefront
 */
export const DEFAULT_SECTION_ORDER: SectionId[] = [
  'hero',
  'trustBadges',
  'categories',
  'featuredProducts',
  'newArrivals',
  'bestSellers',
  'testimonials',
  'brands',
  'newsletter',
  'discountBanners',
];

/**
 * Default color schemes (presets)
 */
export const DEFAULT_COLOR_SCHEMES: ColorScheme[] = [
  {
    id: 'light',
    name: 'Light',
    colors: {
      background: '#ffffff',
      foreground: '#0a0a0a',
      primary: '#3b82f6',
      secondary: '#64748b',
      accent: '#f97316',
      muted: '#f1f5f9',
    },
  },
  {
    id: 'dark',
    name: 'Dark',
    colors: {
      background: '#0a0a0a',
      foreground: '#fafafa',
      primary: '#60a5fa',
      secondary: '#94a3b8',
      accent: '#fb923c',
      muted: '#1e293b',
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    colors: {
      background: '#f0f9ff',
      foreground: '#0c4a6e',
      primary: '#0284c7',
      secondary: '#0ea5e9',
      accent: '#06b6d4',
      muted: '#e0f2fe',
    },
  },
];

/**
 * Hex color validation regex pattern
 * Matches 6-character hex color codes (e.g., #FFFFFF, #4f46e5)
 */
export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

/**
 * Validates if a string is a valid hex color
 */
export function isValidHexColor(color: string): boolean {
  return HEX_COLOR_REGEX.test(color);
}

/**
 * Grid pattern SVG for hero backgrounds
 * Base64 encoded to avoid inline SVG in JSX
 */
export const GRID_PATTERN_SVG = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTTAgMTBMMTAgMEwwIDBMMCAxMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJyZ2JhKDE1LDIzLDQyLDAuMDQpIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=";

/**
 * Generate default trust badges
 */
export function getDefaultTrustBadges(): TrustBadge[] {
  return [
    {
      id: createId(),
      enabled: true,
      icon: 'truck',
      title: 'Free Shipping',
      description: 'On orders over ৳5,000',
    },
    {
      id: createId(),
      enabled: true,
      icon: 'shield',
      title: 'Secure Payment',
      description: '100% secure transactions',
    },
    {
      id: createId(),
      enabled: true,
      icon: 'star',
      title: 'Quality Guarantee',
      description: 'Verified products only',
    },
  ];
}

/**
 * Generate an empty discount banner template
 */
export function createDiscountBanner(overrides?: Partial<DiscountBanner>): DiscountBanner {
  return {
    id: createId(),
    enabled: false,
    text: 'Use code SAVE10 for 10% off your first order!',
    backgroundColor: '#4F46E5',
    textColor: '#FFFFFF',
    position: 'top',
    dismissible: true,
    ...overrides,
  };
}

/**
 * Get the default newsletter section configuration
 */
export function getDefaultNewsletterSection(): NewsletterSection {
  return {
    enabled: false,
    title: 'Stay Updated',
    subtitle: 'Subscribe to our newsletter for exclusive deals and updates',
    placeholder: 'Enter your email',
    buttonText: 'Subscribe',
    successMessage: 'Thanks for subscribing!',
    showIcon: true,
  };
}

/**
 * Get the default testimonials section configuration
 */
export function getDefaultTestimonialsSection(): TestimonialsSection {
  return {
    enabled: false,
    title: 'What Our Customers Say',
    subtitle: 'Real reviews from real customers',
    testimonials: [],
    displayStyle: 'carousel',
    autoplay: true,
  };
}

/**
 * Create a sample testimonial
 */
export function createTestimonial(overrides?: Partial<Testimonial>): Testimonial {
  return {
    id: createId(),
    name: 'Happy Customer',
    content: 'This is a great product! Highly recommended.',
    rating: 5,
    ...overrides,
  };
}

/**
 * Get the default brands section configuration
 */
export function getDefaultBrandsSection(): BrandsSection {
  return {
    enabled: false,
    title: 'Trusted By',
    brands: [],
    grayscale: true,
    autoplay: true,
  };
}

/**
 * Generate default content section
 */
export function getDefaultContentSection(): ContentSection {
  return {
    enabled: false,
    title: '',
    subtitle: '',
    blocks: [],
    padding: 'md',
    maxWidth: '6xl',
  };
}

/**
 * Default currency configuration
 */
export function getDefaultCurrency(): CurrencyConfig {
  return {
    code: 'BDT',
    symbol: '৳',
    symbolPosition: 'before',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    decimalPlaces: 2,
  };
}

/**
 * Get default New Arrivals section configuration
 */
export function getDefaultNewArrivalsSection(): NewArrivalsSection {
  return {
    enabled: true,
    title: 'New Arrivals',
    subtitle: 'Fresh additions to our collection',
    showViewAll: true,
    productsCount: 8,
    columns: {
      mobile: 1,
      tablet: 2,
      desktop: 4,
    },
  };
}

/**
 * Get default Best Sellers section configuration
 */
export function getDefaultBestSellersSection(): BestSellersSection {
  return {
    enabled: true,
    title: 'Best Sellers',
    subtitle: 'Our most popular products',
    showViewAll: true,
    productsCount: 8,
    columns: {
      mobile: 1,
      tablet: 2,
      desktop: 4,
    },
  };
}

/**
 * Get the default storefront configuration
 */
export function getDefaultStorefrontConfig(storeName: string = 'Store'): StorefrontConfig {
  const template = getThemeTemplate('modern');
  
  return {
    version: 1,
    sectionOrder: DEFAULT_SECTION_ORDER,
    currency: getDefaultCurrency(),
    theme: template.theme,
    hero: {
      enabled: true,
      style: 'gradient',
      title: `Welcome to ${storeName}`,
      subtitle: 'Discover amazing products curated just for you',
      backgroundGradient: 'from-blue-50 via-indigo-50 to-purple-50',
      overlayOpacity: 0,
      alignment: 'center',
      minHeight: 'lg',
      primaryCTA: {
        text: 'Shop All Products',
        link: '/products',
        variant: 'primary',
      },
      secondaryCTA: {
        text: 'Browse Categories',
        link: '/categories',
        variant: 'outline',
      },
    },
    featuredProducts: {
      enabled: true,
      title: 'Featured Products',
      subtitle: 'Hand-picked favorites just for you',
      showViewAll: true,
      productsCount: 8,
      cardStyle: 'standard',
      columns: {
        mobile: 1,
        tablet: 2,
        desktop: 4,
      },
    },
    categories: {
      enabled: true,
      title: 'Shop by Category',
      subtitle: 'Explore our curated collections',
      showViewAll: true,
      maxCategories: 8,
      displayStyle: 'grid',
    },
    discountBanners: [],
    trustBadges: {
      enabled: true,
      badges: getDefaultTrustBadges(),
    },
    footer: {
      showDescription: true,
      showContact: true,
      showSocialLinks: false,
      socialLinks: {},
      customLinkGroups: [],
      showPoweredBy: true,
    },
    // New configurable sections
    newArrivals: getDefaultNewArrivalsSection(),
    bestSellers: getDefaultBestSellersSection(),
    newsletter: getDefaultNewsletterSection(),
    testimonials: getDefaultTestimonialsSection(),
    brands: getDefaultBrandsSection(),
    content: getDefaultContentSection(),
  };
}

/**
 * Merge partial config with defaults (deep merge)
 */
export function mergeWithDefaults(
  partial: Partial<StorefrontConfig> | null | undefined,
  storeName: string = 'Store'
): StorefrontConfig {
  const defaults = getDefaultStorefrontConfig(storeName);
  
  if (!partial) {
    return defaults;
  }
  
  return {
    version: partial.version ?? defaults.version,
    sectionOrder: partial.sectionOrder ?? defaults.sectionOrder,
    currency: {
      ...defaults.currency,
      ...partial.currency,
    },
    theme: {
      ...defaults.theme,
      ...partial.theme,
      colors: {
        ...defaults.theme.colors,
        ...partial.theme?.colors,
      },
      colorsDark: partial.theme?.colorsDark ?? defaults.theme.colorsDark,
      typography: {
        ...defaults.theme.typography,
        ...partial.theme?.typography,
      },
    },
    hero: {
      ...defaults.hero,
      ...partial.hero,
      primaryCTA: partial.hero?.primaryCTA ?? defaults.hero.primaryCTA,
      secondaryCTA: partial.hero?.secondaryCTA ?? defaults.hero.secondaryCTA,
    },
    featuredProducts: {
      ...defaults.featuredProducts,
      ...partial.featuredProducts,
      columns: {
        ...defaults.featuredProducts.columns,
        ...partial.featuredProducts?.columns,
      },
    },
    categories: {
      ...defaults.categories,
      ...partial.categories,
    },
    discountBanners: partial.discountBanners ?? defaults.discountBanners,
    trustBadges: {
      ...defaults.trustBadges,
      ...partial.trustBadges,
      badges: partial.trustBadges?.badges ?? defaults.trustBadges.badges,
    },
    footer: {
      ...defaults.footer,
      ...partial.footer,
      socialLinks: {
        ...defaults.footer.socialLinks,
        ...partial.footer?.socialLinks,
      },
      customLinkGroups: partial.footer?.customLinkGroups ?? defaults.footer.customLinkGroups,
    },
    // Configurable product sections
    newArrivals: {
      ...defaults.newArrivals,
      ...partial.newArrivals,
      columns: {
        ...defaults.newArrivals.columns,
        ...partial.newArrivals?.columns,
      },
    },
    bestSellers: {
      ...defaults.bestSellers,
      ...partial.bestSellers,
      columns: {
        ...defaults.bestSellers.columns,
        ...partial.bestSellers?.columns,
      },
    },
    // Optional sections
    newsletter: partial.newsletter ? {
      ...defaults.newsletter!,
      ...partial.newsletter,
    } : defaults.newsletter,
    testimonials: partial.testimonials ? {
      ...defaults.testimonials!,
      ...partial.testimonials,
      testimonials: partial.testimonials.testimonials ?? defaults.testimonials!.testimonials,
    } : defaults.testimonials,
    brands: partial.brands ? {
      ...defaults.brands!,
      ...partial.brands,
      brands: partial.brands.brands ?? defaults.brands!.brands,
    } : defaults.brands,
    content: partial.content ? {
      ...defaults.content!,
      ...partial.content,
      blocks: partial.content.blocks ?? defaults.content!.blocks,
    } : defaults.content,
  };
}

/**
 * Parse storefront config from JSON string
 */
export function parseStorefrontConfig(
  jsonString: string | null | undefined,
  storeName: string = 'Store'
): StorefrontConfig {
  if (!jsonString) {
    return getDefaultStorefrontConfig(storeName);
  }
  
  try {
    const parsed = JSON.parse(jsonString) as Partial<StorefrontConfig>;
    return mergeWithDefaults(parsed, storeName);
  } catch {
    console.error('Failed to parse storefront config, using defaults');
    return getDefaultStorefrontConfig(storeName);
  }
}

/**
 * Stringify storefront config for database storage
 */
export function stringifyStorefrontConfig(config: StorefrontConfig): string {
  return JSON.stringify(config);
}

