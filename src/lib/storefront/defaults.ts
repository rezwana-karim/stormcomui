/**
 * Storefront Configuration Defaults
 * 
 * Default values for storefront configuration.
 * Used when creating a new store or resetting settings.
 */

import type { StorefrontConfig, TrustBadge, DiscountBanner, NewsletterSection, TestimonialsSection, BrandsSection, Testimonial, CategoryPageConfig, CategoryFilterConfig, CategoryHeroConfig, CategoryProductCardConfig, CategoryGridConfig, QuickViewConfig, SizeGuideConfig, CategoryFeaturedConfig, CategoryPromoConfig, SortOption } from './types';
import { getThemeTemplate } from './theme-templates';
import { createId } from '@paralleldrive/cuid2';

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
      description: 'On orders over $50',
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

// ============================================================================
// CATEGORY PAGE BUILDER DEFAULTS
// ============================================================================

/**
 * Get default sort options for category pages
 */
export function getDefaultSortOptions(): SortOption[] {
  return [
    { id: 'newest', label: 'Newest First', value: 'createdAt', direction: 'desc', enabled: true },
    { id: 'oldest', label: 'Oldest First', value: 'createdAt', direction: 'asc', enabled: true },
    { id: 'price-low', label: 'Price: Low to High', value: 'price', direction: 'asc', enabled: true },
    { id: 'price-high', label: 'Price: High to Low', value: 'price', direction: 'desc', enabled: true },
    { id: 'name-az', label: 'Name: A to Z', value: 'name', direction: 'asc', enabled: true },
    { id: 'name-za', label: 'Name: Z to A', value: 'name', direction: 'desc', enabled: true },
    { id: 'popular', label: 'Most Popular', value: 'salesCount', direction: 'desc', enabled: true },
    { id: 'rating', label: 'Highest Rated', value: 'rating', direction: 'desc', enabled: false },
  ];
}

/**
 * Get default category hero configuration
 */
export function getDefaultCategoryHero(): CategoryHeroConfig {
  return {
    enabled: true,
    style: 'banner',
    showImage: true,
    showBreadcrumb: true,
    showProductCount: true,
    showDescription: true,
    height: 'md',
    overlayOpacity: 40,
    textAlignment: 'left',
    showSubcategories: true,
    subcategoryStyle: 'cards',
  };
}

/**
 * Get default category filter configuration
 */
export function getDefaultCategoryFilters(): CategoryFilterConfig {
  return {
    enabled: true,
    displayStyle: 'sidebar',
    position: 'left',
    collapsible: true,
    showCount: true,
    
    priceFilter: {
      enabled: true,
      showSlider: true,
      showInputs: true,
      presetRanges: [
        { min: 0, max: 25, label: 'Under $25' },
        { min: 25, max: 50, label: '$25 - $50' },
        { min: 50, max: 100, label: '$50 - $100' },
        { min: 100, max: 200, label: '$100 - $200' },
        { min: 200, max: Infinity, label: 'Over $200' },
      ],
    },
    
    sizeFilter: {
      enabled: true,
      displayStyle: 'chips',
      showAvailableOnly: true,
    },
    
    colorFilter: {
      enabled: true,
      displayStyle: 'swatches',
      showColorName: true,
    },
    
    brandFilter: {
      enabled: true,
      displayStyle: 'checkboxes',
      showLogo: false,
    },
    
    ratingFilter: {
      enabled: false,
      displayStyle: 'stars',
    },
    
    customFilters: [],
  };
}

/**
 * Get default category product card configuration
 */
export function getDefaultCategoryProductCard(): CategoryProductCardConfig {
  return {
    style: 'standard',
    showQuickView: true,
    showWishlist: true,
    showAddToCart: true,
    showRating: false,
    showBrand: true,
    showBadges: true,
    showComparePrice: true,
    hoverEffect: 'zoom',
    imageAspectRatio: '4:3',
  };
}

/**
 * Get default category grid configuration
 */
export function getDefaultCategoryGrid(): CategoryGridConfig {
  return {
    layout: 'grid',
    columns: {
      mobile: 1,
      tablet: 2,
      desktop: 4,
    },
    gap: 'md',
    showPagination: true,
    paginationStyle: 'numbers',
    productsPerPage: 12,
    sortOptions: getDefaultSortOptions(),
    defaultSort: 'newest',
  };
}

/**
 * Get default quick view configuration
 */
export function getDefaultQuickView(): QuickViewConfig {
  return {
    enabled: true,
    showImages: true,
    showVariants: true,
    showDescription: true,
    showAddToCart: true,
    showWishlist: true,
    showShare: true,
  };
}

/**
 * Get default size guide configuration
 */
export function getDefaultSizeGuide(): SizeGuideConfig {
  return {
    enabled: true,
    showInProductCard: false,
    showInQuickView: true,
    showInProductPage: true,
  };
}

/**
 * Get default category featured products configuration
 */
export function getDefaultCategoryFeatured(): CategoryFeaturedConfig {
  return {
    enabled: false,
    title: 'Featured Products',
    displayStyle: 'carousel',
    maxProducts: 8,
    position: 'top',
  };
}

/**
 * Get default category promo configuration
 */
export function getDefaultCategoryPromo(): CategoryPromoConfig {
  return {
    enabled: false,
    banners: [],
  };
}

/**
 * Get default complete category page configuration
 */
export function getDefaultCategoryPageConfig(): CategoryPageConfig {
  return {
    version: 1,
    hero: getDefaultCategoryHero(),
    filters: getDefaultCategoryFilters(),
    productCard: getDefaultCategoryProductCard(),
    grid: getDefaultCategoryGrid(),
    quickView: getDefaultQuickView(),
    sizeGuide: getDefaultSizeGuide(),
    featured: getDefaultCategoryFeatured(),
    promo: getDefaultCategoryPromo(),
    seo: {
      titleTemplate: '{category} | {store}',
      descriptionTemplate: 'Shop {category} at {store}. Browse our collection and find the perfect products.',
      showStructuredData: true,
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
    // New sections
    newsletter: getDefaultNewsletterSection(),
    testimonials: getDefaultTestimonialsSection(),
    brands: getDefaultBrandsSection(),
    // Category page builder
    categoryPages: getDefaultCategoryPageConfig(),
    categoryOverrides: [],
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
    theme: {
      ...defaults.theme,
      ...partial.theme,
      colors: {
        ...defaults.theme.colors,
        ...partial.theme?.colors,
      },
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
    // New sections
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
    // Category page builder
    categoryPages: partial.categoryPages ? {
      ...defaults.categoryPages!,
      ...partial.categoryPages,
      hero: {
        ...defaults.categoryPages!.hero,
        ...partial.categoryPages.hero,
      },
      filters: {
        ...defaults.categoryPages!.filters,
        ...partial.categoryPages.filters,
        priceFilter: {
          ...defaults.categoryPages!.filters.priceFilter,
          ...partial.categoryPages.filters?.priceFilter,
        },
        sizeFilter: {
          ...defaults.categoryPages!.filters.sizeFilter,
          ...partial.categoryPages.filters?.sizeFilter,
        },
        colorFilter: {
          ...defaults.categoryPages!.filters.colorFilter,
          ...partial.categoryPages.filters?.colorFilter,
        },
        brandFilter: {
          ...defaults.categoryPages!.filters.brandFilter,
          ...partial.categoryPages.filters?.brandFilter,
        },
        ratingFilter: {
          ...defaults.categoryPages!.filters.ratingFilter,
          ...partial.categoryPages.filters?.ratingFilter,
        },
        customFilters: partial.categoryPages.filters?.customFilters ?? defaults.categoryPages!.filters.customFilters,
      },
      productCard: {
        ...defaults.categoryPages!.productCard,
        ...partial.categoryPages.productCard,
      },
      grid: {
        ...defaults.categoryPages!.grid,
        ...partial.categoryPages.grid,
        columns: {
          ...defaults.categoryPages!.grid.columns,
          ...partial.categoryPages.grid?.columns,
        },
        sortOptions: partial.categoryPages.grid?.sortOptions ?? defaults.categoryPages!.grid.sortOptions,
      },
      quickView: {
        ...defaults.categoryPages!.quickView,
        ...partial.categoryPages.quickView,
      },
      sizeGuide: {
        ...defaults.categoryPages!.sizeGuide,
        ...partial.categoryPages.sizeGuide,
      },
      featured: {
        ...defaults.categoryPages!.featured,
        ...partial.categoryPages.featured,
      },
      promo: {
        ...defaults.categoryPages!.promo,
        ...partial.categoryPages.promo,
        banners: partial.categoryPages.promo?.banners ?? defaults.categoryPages!.promo.banners,
      },
      seo: {
        ...defaults.categoryPages!.seo,
        ...partial.categoryPages.seo,
      },
    } : defaults.categoryPages,
    categoryOverrides: partial.categoryOverrides ?? defaults.categoryOverrides,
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
