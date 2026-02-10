/**
 * Cache Configuration for Next.js 16 Cache Components
 * 
 * This file defines cache profiles and utilities for the StormCom e-commerce platform.
 * Uses the new Next.js 16 caching model with cacheLife, cacheTag, and updateTag.
 * 
 * @see https://nextjs.org/docs/app/building-your-application/caching
 */

/**
 * Cache profile types based on data volatility
 * 
 * - static: Rarely changes (store settings, categories structure)
 * - semi-static: Changes occasionally (product catalog, brands)
 * - dynamic: Changes frequently (inventory, orders)
 * - real-time: Changes constantly (cart, live prices)
 */
export type CacheProfile = 'static' | 'semi-static' | 'dynamic' | 'real-time';

/**
 * Cache durations in seconds
 * Based on Next.js 16 best practices for e-commerce
 */
export const CACHE_DURATIONS = {
  // Static content (1 hour - 1 day)
  static: {
    stale: 3600,      // 1 hour - can serve stale while revalidating
    revalidate: 86400, // 1 day - background refresh
    expire: 604800,   // 1 week - max cache life
  },
  
  // Semi-static content (5 min - 1 hour)
  'semi-static': {
    stale: 300,       // 5 minutes
    revalidate: 3600, // 1 hour
    expire: 86400,    // 1 day
  },
  
  // Dynamic content (30s - 5 min)
  dynamic: {
    stale: 30,        // 30 seconds
    revalidate: 300,  // 5 minutes
    expire: 3600,     // 1 hour
  },
  
  // Real-time content (0 - 30s)
  'real-time': {
    stale: 0,         // No stale serving
    revalidate: 30,   // 30 seconds
    expire: 60,       // 1 minute max
  },
} as const;

/**
 * Entity-specific cache configurations
 * Maps domain entities to appropriate cache profiles
 */
export const ENTITY_CACHE_CONFIG = {
  // Store and organization settings (rarely change)
  store: {
    profile: 'static' as CacheProfile,
    tags: (storeId: string) => [`store-${storeId}`, 'stores'],
  },
  storeSettings: {
    profile: 'static' as CacheProfile,
    tags: (storeId: string) => [`store-settings-${storeId}`, `store-${storeId}`],
  },
  
  // Categories and brands (change occasionally)
  category: {
    profile: 'static' as CacheProfile,
    tags: (storeId: string, categoryId?: string) => 
      categoryId 
        ? [`category-${categoryId}`, `store-categories-${storeId}`, 'categories']
        : [`store-categories-${storeId}`, 'categories'],
  },
  brand: {
    profile: 'static' as CacheProfile,
    tags: (storeId: string, brandId?: string) =>
      brandId
        ? [`brand-${brandId}`, `store-brands-${storeId}`, 'brands']
        : [`store-brands-${storeId}`, 'brands'],
  },
  
  // Products (semi-static, cached but refreshed hourly)
  product: {
    profile: 'semi-static' as CacheProfile,
    tags: (storeId: string, productId?: string) =>
      productId
        ? [`product-${productId}`, `store-products-${storeId}`, 'products']
        : [`store-products-${storeId}`, 'products'],
  },
  productList: {
    profile: 'semi-static' as CacheProfile,
    tags: (storeId: string, categoryId?: string) =>
      categoryId
        ? [`product-list-${storeId}-${categoryId}`, `store-products-${storeId}`]
        : [`product-list-${storeId}`, `store-products-${storeId}`],
  },
  
  // Inventory (dynamic, needs fresh data)
  inventory: {
    profile: 'dynamic' as CacheProfile,
    tags: (productId: string, variantId?: string) =>
      variantId
        ? [`inventory-${productId}-${variantId}`, `inventory-${productId}`, 'inventory']
        : [`inventory-${productId}`, 'inventory'],
  },
  
  // Orders (dynamic to real-time)
  order: {
    profile: 'dynamic' as CacheProfile,
    tags: (storeId: string, orderId?: string) =>
      orderId
        ? [`order-${orderId}`, `store-orders-${storeId}`, 'orders']
        : [`store-orders-${storeId}`, 'orders'],
  },
  orderList: {
    profile: 'dynamic' as CacheProfile,
    tags: (storeId: string, customerId?: string) =>
      customerId
        ? [`orders-customer-${customerId}`, `store-orders-${storeId}`]
        : [`store-orders-${storeId}`],
  },
  
  // Customers (semi-static)
  customer: {
    profile: 'semi-static' as CacheProfile,
    tags: (storeId: string, customerId?: string) =>
      customerId
        ? [`customer-${customerId}`, `store-customers-${storeId}`, 'customers']
        : [`store-customers-${storeId}`, 'customers'],
  },
  
  // Reviews (semi-static)
  review: {
    profile: 'semi-static' as CacheProfile,
    tags: (productId: string) => [`reviews-${productId}`, 'reviews'],
  },
  
  // User data (dynamic)
  user: {
    profile: 'dynamic' as CacheProfile,
    tags: (userId: string) => [`user-${userId}`, 'users'],
  },
  
  // Dashboard analytics (dynamic)
  analytics: {
    profile: 'dynamic' as CacheProfile,
    tags: (storeId: string) => [`analytics-${storeId}`, 'analytics'],
  },
} as const;

/**
 * Get cache tags for an entity
 * 
 * @example
 * const tags = getCacheTags('product', storeId, productId);
 * // Returns: ['product-xyz', 'store-products-abc', 'products']
 */
export function getCacheTags(
  entity: keyof typeof ENTITY_CACHE_CONFIG,
  ...args: string[]
): string[] {
  const config = ENTITY_CACHE_CONFIG[entity];
  // @ts-expect-error - Dynamic args based on entity type
  return config.tags(...args);
}

/**
 * Get cache profile for an entity
 */
export function getCacheProfile(entity: keyof typeof ENTITY_CACHE_CONFIG): CacheProfile {
  return ENTITY_CACHE_CONFIG[entity].profile;
}

/**
 * Get cache duration config for a profile
 */
export function getCacheDuration(profile: CacheProfile) {
  return CACHE_DURATIONS[profile];
}

/**
 * Cache key generators for consistent key formatting
 */
export const CACHE_KEYS = {
  // Store keys
  store: (storeId: string) => `store:${storeId}`,
  storeBySlug: (slug: string) => `store:slug:${slug}`,
  storeSettings: (storeId: string) => `store:${storeId}:settings`,
  
  // Product keys
  product: (productId: string) => `product:${productId}`,
  productBySlug: (storeId: string, slug: string) => `store:${storeId}:product:slug:${slug}`,
  productList: (storeId: string, options?: { categoryId?: string; page?: number }) => {
    let key = `store:${storeId}:products`;
    if (options?.categoryId) key += `:category:${options.categoryId}`;
    if (options?.page) key += `:page:${options.page}`;
    return key;
  },
  
  // Inventory keys
  inventory: (productId: string, variantId?: string) => 
    variantId 
      ? `inventory:${productId}:${variantId}` 
      : `inventory:${productId}`,
  
  // Order keys
  order: (orderId: string) => `order:${orderId}`,
  orderList: (storeId: string, options?: { status?: string; page?: number }) => {
    let key = `store:${storeId}:orders`;
    if (options?.status) key += `:status:${options.status}`;
    if (options?.page) key += `:page:${options.page}`;
    return key;
  },
  
  // Customer keys
  customer: (customerId: string) => `customer:${customerId}`,
  customerByEmail: (storeId: string, email: string) => `store:${storeId}:customer:email:${email}`,
  
  // Category keys
  category: (categoryId: string) => `category:${categoryId}`,
  categoryTree: (storeId: string) => `store:${storeId}:categories:tree`,
  
  // Brand keys
  brand: (brandId: string) => `brand:${brandId}`,
  brandList: (storeId: string) => `store:${storeId}:brands`,
  
  // Analytics keys
  dashboardStats: (storeId: string, period: string) => `store:${storeId}:analytics:${period}`,
} as const;

/**
 * Mutation tags to invalidate when data changes
 * Maps mutation operations to affected cache tags
 */
export const MUTATION_INVALIDATION_MAP = {
  // Product mutations
  'product.create': (storeId: string) => [
    `store-products-${storeId}`,
    'products',
  ],
  'product.update': (storeId: string, productId: string) => [
    `product-${productId}`,
    `store-products-${storeId}`,
    'products',
  ],
  'product.delete': (storeId: string, productId: string) => [
    `product-${productId}`,
    `store-products-${storeId}`,
    'products',
  ],
  
  // Inventory mutations
  'inventory.update': (productId: string, variantId?: string) => 
    variantId
      ? [`inventory-${productId}-${variantId}`, `inventory-${productId}`, 'inventory']
      : [`inventory-${productId}`, 'inventory'],
  
  // Order mutations
  'order.create': (storeId: string, customerId?: string) => {
    const tags = [`store-orders-${storeId}`, 'orders'];
    if (customerId) tags.push(`orders-customer-${customerId}`);
    return tags;
  },
  'order.update': (storeId: string, orderId: string) => [
    `order-${orderId}`,
    `store-orders-${storeId}`,
    'orders',
  ],
  
  // Customer mutations
  'customer.create': (storeId: string) => [
    `store-customers-${storeId}`,
    'customers',
  ],
  'customer.update': (storeId: string, customerId: string) => [
    `customer-${customerId}`,
    `store-customers-${storeId}`,
    'customers',
  ],
  
  // Category mutations
  'category.create': (storeId: string) => [
    `store-categories-${storeId}`,
    'categories',
  ],
  'category.update': (storeId: string, categoryId: string) => [
    `category-${categoryId}`,
    `store-categories-${storeId}`,
    'categories',
  ],
  
  // Store mutations
  'store.update': (storeId: string) => [
    `store-${storeId}`,
    `store-settings-${storeId}`,
    'stores',
  ],
} as const;

/**
 * Helper to get invalidation tags for a mutation
 * 
 * @example
 * const tags = getInvalidationTags('product.update', storeId, productId);
 * // Then call updateTag() or revalidateTag() for each tag
 */
export function getInvalidationTags(
  mutation: keyof typeof MUTATION_INVALIDATION_MAP,
  ...args: string[]
): string[] {
  const generator = MUTATION_INVALIDATION_MAP[mutation];
  // @ts-expect-error - Dynamic args based on mutation type
  return generator(...args);
}

