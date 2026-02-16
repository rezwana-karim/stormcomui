/**
 * Cache Utilities for Next.js 16
 * 
 * Provides wrapper functions for caching data with proper tag management
 * and invalidation patterns for the StormCom e-commerce platform.
 * 
 * @module cache-utils
 */

import { cache } from 'react';
import { revalidateTag } from 'next/cache';
import { 
  ENTITY_CACHE_CONFIG, 
  getCacheTags, 
  getInvalidationTags,
  type CacheProfile 
} from './cache-config';

/**
 * Memoize a function using React's cache() for request deduplication
 * 
 * This prevents duplicate database calls within the same request lifecycle.
 * Combined with cacheTag for cross-request caching.
 * 
 * @example
 * export const getProduct = memoize(async (productId: string) => {
 *   return prisma.product.findUnique({ where: { id: productId } });
 * });
 */
export function memoize<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>
): (...args: TArgs) => Promise<TResult> {
  return cache(fn);
}

/**
 * Cache invalidation helper for Server Actions
 * 
 * Invalidates all relevant cache tags when data is mutated.
 * Uses revalidateTag for background revalidation.
 * 
 * @example
 * // In a Server Action after updating a product:
 * await invalidateCache('product.update', storeId, productId);
 */
export async function invalidateCache(
  mutation: Parameters<typeof getInvalidationTags>[0],
  ...args: string[]
): Promise<void> {
  const tags = getInvalidationTags(mutation, ...args);
  
  // Invalidate all affected tags with 'max' profile for stale-while-revalidate
  for (const tag of tags) {
    revalidateTag(tag, 'max');
  }
}

/**
 * Batch cache invalidation for multiple mutations
 * 
 * @example
 * await invalidateCacheBatch([
 *   { mutation: 'product.update', args: [storeId, productId] },
 *   { mutation: 'inventory.update', args: [productId] },
 * ]);
 */
export async function invalidateCacheBatch(
  mutations: Array<{
    mutation: Parameters<typeof getInvalidationTags>[0];
    args: string[];
  }>
): Promise<void> {
  const allTags = new Set<string>();
  
  for (const { mutation, args } of mutations) {
    const tags = getInvalidationTags(mutation, ...args);
    tags.forEach(tag => allTags.add(tag));
  }
  
  // Deduplicated tag invalidation
  for (const tag of allTags) {
    revalidateTag(tag, 'max');
  }
}

/**
 * Entity-specific cache tag helpers
 * 
 * Use these in Server Components and data-fetching functions
 * to properly tag cached data for later invalidation.
 */
export const cacheTagHelpers = {
  /**
   * Get cache tags for store data
   */
  store: (storeId: string) => getCacheTags('store', storeId),
  
  /**
   * Get cache tags for store settings
   */
  storeSettings: (storeId: string) => getCacheTags('storeSettings', storeId),
  
  /**
   * Get cache tags for a product
   */
  product: (storeId: string, productId?: string) => getCacheTags('product', storeId, productId ?? ''),
  
  /**
   * Get cache tags for a product list
   */
  productList: (storeId: string, categoryId?: string) => getCacheTags('productList', storeId, categoryId ?? ''),
  
  /**
   * Get cache tags for inventory
   */
  inventory: (productId: string, variantId?: string) => getCacheTags('inventory', productId, variantId ?? ''),
  
  /**
   * Get cache tags for an order
   */
  order: (storeId: string, orderId?: string) => getCacheTags('order', storeId, orderId ?? ''),
  
  /**
   * Get cache tags for order list
   */
  orderList: (storeId: string, customerId?: string) => getCacheTags('orderList', storeId, customerId ?? ''),
  
  /**
   * Get cache tags for a customer
   */
  customer: (storeId: string, customerId?: string) => getCacheTags('customer', storeId, customerId ?? ''),
  
  /**
   * Get cache tags for a category
   */
  category: (storeId: string, categoryId?: string) => getCacheTags('category', storeId, categoryId ?? ''),
  
  /**
   * Get cache tags for a brand
   */
  brand: (storeId: string, brandId?: string) => getCacheTags('brand', storeId, brandId ?? ''),
  
  /**
   * Get cache tags for reviews
   */
  reviews: (productId: string) => getCacheTags('review', productId),
  
  /**
   * Get cache tags for user data
   */
  user: (userId: string) => getCacheTags('user', userId),
  
  /**
   * Get cache tags for analytics
   */
  analytics: (storeId: string) => getCacheTags('analytics', storeId),
};

/**
 * Invalidation helpers for common mutations
 * 
 * Use these after performing database mutations to ensure
 * cached data is refreshed.
 */
export const invalidateHelpers = {
  /**
   * Invalidate after creating a product
   */
  productCreated: (storeId: string) => invalidateCache('product.create', storeId),
  
  /**
   * Invalidate after updating a product
   */
  productUpdated: (storeId: string, productId: string) => 
    invalidateCache('product.update', storeId, productId),
  
  /**
   * Invalidate after deleting a product
   */
  productDeleted: (storeId: string, productId: string) =>
    invalidateCache('product.delete', storeId, productId),
  
  /**
   * Invalidate after inventory change
   */
  inventoryUpdated: (productId: string, variantId?: string) =>
    invalidateCache('inventory.update', productId, variantId ?? ''),
  
  /**
   * Invalidate after creating an order
   */
  orderCreated: (storeId: string, customerId?: string) =>
    invalidateCache('order.create', storeId, customerId ?? ''),
  
  /**
   * Invalidate after updating an order
   */
  orderUpdated: (storeId: string, orderId: string) =>
    invalidateCache('order.update', storeId, orderId),
  
  /**
   * Invalidate after creating a customer
   */
  customerCreated: (storeId: string) =>
    invalidateCache('customer.create', storeId),
  
  /**
   * Invalidate after updating a customer
   */
  customerUpdated: (storeId: string, customerId: string) =>
    invalidateCache('customer.update', storeId, customerId),
  
  /**
   * Invalidate after category mutation
   */
  categoryCreated: (storeId: string) =>
    invalidateCache('category.create', storeId),
  
  categoryUpdated: (storeId: string, categoryId: string) =>
    invalidateCache('category.update', storeId, categoryId),
  
  /**
   * Invalidate after store update
   */
  storeUpdated: (storeId: string) =>
    invalidateCache('store.update', storeId),
};

/**
 * Type-safe cache configuration access
 */
export function getEntityCacheConfig<T extends keyof typeof ENTITY_CACHE_CONFIG>(
  entity: T
): typeof ENTITY_CACHE_CONFIG[T] {
  return ENTITY_CACHE_CONFIG[entity];
}

/**
 * Check if an entity should use dynamic rendering
 * (real-time or dynamic cache profiles should not be statically rendered)
 */
export function shouldUseDynamicRendering(entity: keyof typeof ENTITY_CACHE_CONFIG): boolean {
  const profile = ENTITY_CACHE_CONFIG[entity].profile;
  return profile === 'dynamic' || profile === 'real-time';
}

/**
 * Get revalidation time in seconds for an entity
 */
export function getRevalidateTime(entity: keyof typeof ENTITY_CACHE_CONFIG): number {
  const profile = ENTITY_CACHE_CONFIG[entity].profile as CacheProfile;
  
  switch (profile) {
    case 'static':
      return 86400; // 1 day
    case 'semi-static':
      return 3600; // 1 hour
    case 'dynamic':
      return 300; // 5 minutes
    case 'real-time':
      return 30; // 30 seconds
    default:
      return 3600; // Default to 1 hour
  }
}

// ============================================================================
// UNSTABLE_CACHE WRAPPERS FOR PERSISTENT CACHING
// ============================================================================

/**
 * Import unstable_cache from Next.js for persistent caching across requests
 * This is the recommended way to cache data in Next.js 16 for:
 * - Dashboard statistics
 * - Product listings
 * - Category/brand lists
 * - Analytics data
 */
import { unstable_cache } from 'next/cache';

/**
 * Simple cache duration presets (in seconds)
 * Use these for unstable_cache revalidate parameter
 */
export const SIMPLE_CACHE_DURATIONS = {
  /** Real-time data - 30 seconds */
  realTime: 30,
  /** Dynamic data - 5 minutes */
  dynamic: 300,
  /** Semi-static data - 1 hour */
  semiStatic: 3600,
  /** Static data - 1 day */
  static: 86400,
  /** Long-term static - 1 week */
  longTerm: 604800,
} as const;

/**
 * Create a cached function with proper tags for invalidation
 * 
 * @example
 * const getDashboardStats = createCachedQuery(
 *   async (storeId: string) => {
 *     return prisma.order.aggregate({ ... });
 *   },
 *   ['dashboard-stats'],
 *   { revalidate: SIMPLE_CACHE_DURATIONS.dynamic }
 * );
 */
export function createCachedQuery<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  tags: string[],
  options: {
    revalidate?: number;
    keyParts?: string[];
  } = {}
): (...args: TArgs) => Promise<TResult> {
  const { revalidate = SIMPLE_CACHE_DURATIONS.dynamic, keyParts = [] } = options;
  
  return unstable_cache(fn, keyParts.length > 0 ? keyParts : undefined, {
    tags,
    revalidate,
  });
}

/**
 * Create a store-scoped cached query with automatic tag management
 * 
 * @example
 * const getStoreProducts = createStoreCachedQuery(
 *   'productList',
 *   async (storeId: string, filters?: ProductFilters) => {
 *     return prisma.product.findMany({ where: { storeId, ...filters } });
 *   }
 * );
 */
export function createStoreCachedQuery<TResult, TFilters = unknown>(
  entity: keyof typeof ENTITY_CACHE_CONFIG,
  fn: (storeId: string, filters?: TFilters) => Promise<TResult>
): (storeId: string, filters?: TFilters) => Promise<TResult> {
  const _config = ENTITY_CACHE_CONFIG[entity];
  const revalidate = getRevalidateTime(entity);
  
  // Wrap with unstable_cache
  return async (storeId: string, filters?: TFilters) => {
    const tags = getCacheTags(entity, storeId);
    
    // Create cache key from storeId and filters
    const cacheKey = [entity, storeId, JSON.stringify(filters ?? {})];
    
    const cachedFn = unstable_cache(
      () => fn(storeId, filters),
      cacheKey,
      {
        tags,
        revalidate,
      }
    );
    
    return cachedFn();
  };
}

/**
 * Dashboard statistics cache wrapper
 * Cached for 5 minutes (dynamic profile)
 * 
 * @example
 * const stats = await cachedDashboardStats(storeId, async () => {
 *   return { totalOrders, totalRevenue, ... };
 * });
 */
export async function cachedDashboardStats<T>(
  storeId: string,
  fetchFn: () => Promise<T>
): Promise<T> {
  const tags = [...getCacheTags('analytics', storeId), `dashboard:${storeId}`];
  
  const cachedFn = unstable_cache(
    fetchFn,
    ['dashboard-stats', storeId],
    {
      tags,
      revalidate: SIMPLE_CACHE_DURATIONS.dynamic,
    }
  );
  
  return cachedFn();
}

/**
 * Product listing cache wrapper
 * Cached for 5 minutes with proper tag invalidation
 * 
 * @example
 * const products = await cachedProductList(storeId, categoryId, async () => {
 *   return prisma.product.findMany({ ... });
 * });
 */
export async function cachedProductList<T>(
  storeId: string,
  categoryId: string | undefined,
  fetchFn: () => Promise<T>
): Promise<T> {
  const tags = getCacheTags('productList', storeId, categoryId ?? '');
  
  const cachedFn = unstable_cache(
    fetchFn,
    ['product-list', storeId, categoryId ?? 'all'],
    {
      tags,
      revalidate: SIMPLE_CACHE_DURATIONS.dynamic,
    }
  );
  
  return cachedFn();
}

/**
 * Category tree cache wrapper
 * Cached for 1 hour (semi-static profile)
 * 
 * @example
 * const categories = await cachedCategoryTree(storeId, async () => {
 *   return prisma.category.findMany({ ... });
 * });
 */
export async function cachedCategoryTree<T>(
  storeId: string,
  fetchFn: () => Promise<T>
): Promise<T> {
  const tags = getCacheTags('category', storeId);
  
  const cachedFn = unstable_cache(
    fetchFn,
    ['category-tree', storeId],
    {
      tags,
      revalidate: SIMPLE_CACHE_DURATIONS.semiStatic,
    }
  );
  
  return cachedFn();
}

/**
 * Store settings cache wrapper
 * Cached for 1 hour (semi-static profile)
 */
export async function cachedStoreSettings<T>(
  storeId: string,
  fetchFn: () => Promise<T>
): Promise<T> {
  const tags = getCacheTags('storeSettings', storeId);
  
  const cachedFn = unstable_cache(
    fetchFn,
    ['store-settings', storeId],
    {
      tags,
      revalidate: SIMPLE_CACHE_DURATIONS.semiStatic,
    }
  );
  
  return cachedFn();
}

/**
 * Customer list cache wrapper
 * Cached for 5 minutes (dynamic profile)
 */
export async function cachedCustomerList<T>(
  storeId: string,
  fetchFn: () => Promise<T>
): Promise<T> {
  const tags = getCacheTags('customer', storeId);
  
  const cachedFn = unstable_cache(
    fetchFn,
    ['customer-list', storeId],
    {
      tags,
      revalidate: SIMPLE_CACHE_DURATIONS.dynamic,
    }
  );
  
  return cachedFn();
}

/**
 * Order statistics cache wrapper
 * Cached for 30 seconds (real-time profile)
 */
export async function cachedOrderStats<T>(
  storeId: string,
  fetchFn: () => Promise<T>
): Promise<T> {
  const tags = getCacheTags('orderList', storeId);
  
  const cachedFn = unstable_cache(
    fetchFn,
    ['order-stats', storeId],
    {
      tags,
      revalidate: SIMPLE_CACHE_DURATIONS.realTime,
    }
  );
  
  return cachedFn();
}

