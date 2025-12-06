/**
 * Storefront Configuration Types
 * Defines types for tenant-configurable storefront homepage and theme settings
 */

/**
 * Hero section configuration for storefront homepage
 */
export interface HeroConfig {
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  backgroundImage?: string;
  enabled: boolean;
}

/**
 * Categories section configuration
 */
export interface CategoriesConfig {
  title: string;
  subtitle?: string;
  showCount?: number;
  displayStyle: "grid" | "carousel";
  enabled: boolean;
}

/**
 * Featured products section configuration
 */
export interface FeaturedProductsConfig {
  title: string;
  subtitle?: string;
  maxProducts: number;
  displayStyle: "grid" | "carousel";
  enabled: boolean;
}

/**
 * Newsletter subscription section configuration
 */
export interface NewsletterConfig {
  title: string;
  subtitle?: string;
  placeholder: string;
  buttonText: string;
  enabled: boolean;
}

/**
 * Trust badges configuration (e.g., "Free Shipping", "30-Day Returns")
 */
export interface TrustBadgesConfig {
  enabled: boolean;
  badges: Array<{
    icon: string;
    title: string;
    description: string;
  }>;
}

/**
 * Complete storefront configuration interface
 * Used for tenant-specific homepage layout and theme customization
 */
export interface StorefrontConfig {
  // Homepage sections
  hero: HeroConfig;
  categories: CategoriesConfig;
  featuredProducts: FeaturedProductsConfig;
  newsletter: NewsletterConfig;
  trustBadges: TrustBadgesConfig;
  
  // Theme settings
  theme: {
    primaryColor?: string;
    accentColor?: string;
    fontFamily?: string;
  };
  
  // SEO settings
  seo: {
    title?: string;
    description?: string;
    keywords?: string[];
  };
}
