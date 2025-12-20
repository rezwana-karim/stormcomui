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
