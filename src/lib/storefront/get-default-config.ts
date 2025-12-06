import type { StorefrontConfig } from "@/types/storefront-config";

/**
 * Generate default storefront configuration for a store
 * Uses store name and description to create sensible defaults
 * 
 * @param storeName - The name of the store
 * @param storeDescription - Optional description of the store
 * @returns Complete StorefrontConfig with default values
 */
export function getDefaultStorefrontConfig(
  storeName: string,
  storeDescription?: string | null
): StorefrontConfig {
  return {
    // Hero section
    hero: {
      title: `Welcome to ${storeName}`,
      subtitle: storeDescription || `Discover amazing products at ${storeName}`,
      ctaText: "Shop Now",
      ctaLink: "/products",
      enabled: true,
    },

    // Categories section
    categories: {
      title: "Shop by Category",
      subtitle: "Explore our wide range of products",
      showCount: 6,
      displayStyle: "grid",
      enabled: true,
    },

    // Featured products section
    featuredProducts: {
      title: "Featured Products",
      subtitle: "Check out our hand-picked selection",
      maxProducts: 8,
      displayStyle: "grid",
      enabled: true,
    },

    // Newsletter section
    newsletter: {
      title: "Stay Updated",
      subtitle: "Subscribe to our newsletter for exclusive offers and updates",
      placeholder: "Enter your email",
      buttonText: "Subscribe",
      enabled: true,
    },

    // Trust badges
    trustBadges: {
      enabled: true,
      badges: [
        {
          icon: "truck",
          title: "Free Shipping",
          description: "On orders over $50",
        },
        {
          icon: "shield-check",
          title: "Secure Payment",
          description: "100% secure checkout",
        },
        {
          icon: "refresh-cw",
          title: "Easy Returns",
          description: "30-day return policy",
        },
        {
          icon: "headset",
          title: "24/7 Support",
          description: "Dedicated customer service",
        },
      ],
    },

    // Theme settings (can be customized per tenant)
    theme: {
      primaryColor: undefined,
      accentColor: undefined,
      fontFamily: undefined,
    },

    // SEO settings
    seo: {
      title: storeName,
      description: storeDescription || `Shop at ${storeName} for quality products`,
      keywords: [],
    },
  };
}
