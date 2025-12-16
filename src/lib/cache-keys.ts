/**
 * Cache Key Strategy
 * 
 * Centralized cache key generation for consistent naming across the application.
 * Supports multi-tenant isolation and various lookup patterns.
 */

export const CacheKeys = {
  /**
   * Storefront configuration by store ID
   */
  storefrontById: (storeId: string) => `storefront:id:${storeId}`,

  /**
   * Storefront configuration by slug
   */
  storefrontBySlug: (slug: string) => `storefront:slug:${slug}`,

  /**
   * Storefront configuration by subdomain
   */
  storefrontBySubdomain: (subdomain: string) => `storefront:subdomain:${subdomain}`,

  /**
   * Store metadata (id, slug, subdomain mapping)
   */
  storeMetadata: (identifier: string) => `store:meta:${identifier}`,

  /**
   * Product listing cache
   */
  productsByStore: (storeId: string, page: number = 1) =>
    `products:store:${storeId}:page:${page}`,

  /**
   * Product detail cache
   */
  productBySlug: (storeId: string, productSlug: string) =>
    `product:${storeId}:${productSlug}`,

  /**
   * Category cache
   */
  categoriesByStore: (storeId: string) => `categories:store:${storeId}`,

  /**
   * Store lookup cache (subdomain -> storeId)
   */
  storeLookup: (subdomain: string) => `lookup:subdomain:${subdomain}`,

  /**
   * Get all storefront keys for a store (for batch invalidation)
   */
  allStorefrontKeys: (storeId: string, slug?: string, subdomain?: string) => {
    const keys = [CacheKeys.storefrontById(storeId)];
    
    if (slug) {
      keys.push(CacheKeys.storefrontBySlug(slug));
    }
    
    if (subdomain) {
      keys.push(CacheKeys.storefrontBySubdomain(subdomain));
    }
    
    return keys;
  },
} as const;

/**
 * Cache TTL (Time To Live) in seconds
 */
export const CacheTTL = {
  /** Storefront configuration (5 minutes - frequently updated) */
  STOREFRONT: 5 * 60,

  /** Store metadata (1 hour - rarely changes) */
  STORE_METADATA: 60 * 60,

  /** Product listings (10 minutes) */
  PRODUCTS: 10 * 60,

  /** Product details (15 minutes) */
  PRODUCT_DETAIL: 15 * 60,

  /** Categories (30 minutes) */
  CATEGORIES: 30 * 60,

  /** Store lookup (24 hours - very stable) */
  STORE_LOOKUP: 24 * 60 * 60,

  /** Short-lived (1 minute - for highly dynamic data) */
  SHORT: 60,

  /** Long-lived (1 day - for static data) */
  LONG: 24 * 60 * 60,
} as const;

/**
 * Cache tag patterns for Next.js revalidation
 */
export const CacheTags = {
  storefront: (storeId: string) => `storefront:${storeId}`,
  store: (slug: string) => `store:${slug}`,
  products: (storeId: string) => `products:${storeId}`,
  product: (storeId: string, productSlug: string) => `product:${storeId}:${productSlug}`,
} as const;
