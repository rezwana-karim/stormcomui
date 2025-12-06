/**
 * Storefront Configuration Types
 * Shared types for multi-tenant storefront configuration
 */

export interface HeroConfig {
  title: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  backgroundImage?: string;
  overlayOpacity?: number;
}

export interface CategoryConfig {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
}

export interface CategoriesConfig {
  enabled: boolean;
  title?: string;
  subtitle?: string;
  categories: CategoryConfig[];
}

export interface FeaturedProductsConfig {
  enabled: boolean;
  title?: string;
  subtitle?: string;
  limit?: number;
}

export interface TrustBadge {
  icon: string;
  title: string;
  description: string;
}

export interface TrustBadgesConfig {
  enabled: boolean;
  badges: TrustBadge[];
}

export interface NewsletterConfig {
  enabled: boolean;
  title?: string;
  subtitle?: string;
  placeholder?: string;
  buttonText?: string;
}

export interface StorefrontConfig {
  hero: HeroConfig;
  categories: CategoriesConfig;
  featuredProducts: FeaturedProductsConfig;
  trustBadges: TrustBadgesConfig;
  newsletter: NewsletterConfig;
}

/**
 * Get default storefront configuration
 * @param storeName - Store name for dynamic config
 * @param storeDescription - Store description for dynamic config
 * @returns Default storefront configuration
 */
export function getDefaultStorefrontConfig(
  storeName: string,
  storeDescription?: string
): StorefrontConfig {
  return {
    hero: {
      title: `Welcome to ${storeName}`,
      subtitle: storeDescription || `Discover amazing products at ${storeName}`,
      ctaText: "Shop Now",
      ctaLink: "/products",
      overlayOpacity: 0.4,
    },
    categories: {
      enabled: true,
      title: "Shop by Category",
      subtitle: "Browse our curated collections",
      categories: [],
    },
    featuredProducts: {
      enabled: true,
      title: "Featured Products",
      subtitle: "Hand-picked items just for you",
      limit: 8,
    },
    trustBadges: {
      enabled: true,
      badges: [
        {
          icon: "truck",
          title: "Free Shipping",
          description: "On orders over $50",
        },
        {
          icon: "refresh",
          title: "Easy Returns",
          description: "30-day return policy",
        },
        {
          icon: "shield",
          title: "Secure Payment",
          description: "100% secure checkout",
        },
        {
          icon: "headphones",
          title: "24/7 Support",
          description: "Dedicated customer service",
        },
      ],
    },
    newsletter: {
      enabled: true,
      title: "Stay Updated",
      subtitle: "Subscribe to our newsletter for exclusive offers and updates",
      placeholder: "Enter your email",
      buttonText: "Subscribe",
    },
  };
}
