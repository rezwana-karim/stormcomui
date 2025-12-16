/**
 * Storefront Cache Utility
 * 
 * High-level caching functions for storefront configurations.
 * Provides read-through cache with automatic fallback to database.
 */

import { safeRedisOp, isRedisAvailable } from './redis';
import { CacheKeys, CacheTTL } from './cache-keys';
import prisma from './prisma';
import { parseStorefrontConfig } from './storefront/defaults';
import type { StorefrontConfig } from './storefront/types';

export interface CachedStorefront {
  config: StorefrontConfig;
  storeId: string;
  slug: string;
  subdomain: string | null;
  updatedAt: Date;
}

/**
 * Storefront Cache Manager
 */
export const StorefrontCache = {
  /**
   * Get storefront by store ID (with caching)
   */
  async getById(storeId: string): Promise<CachedStorefront | null> {
    const cacheKey = CacheKeys.storefrontById(storeId);

    // Try cache first
    if (isRedisAvailable()) {
      const cached = await safeRedisOp(async (redis) => {
        const data = await redis.get<string>(cacheKey);
        return data ? JSON.parse(data) : null;
      });

      if (cached) {
        console.log(`[Cache HIT] Storefront by ID: ${storeId}`);
        return {
          ...cached,
          updatedAt: new Date(cached.updatedAt),
        };
      }
      console.log(`[Cache MISS] Storefront by ID: ${storeId}`);
    }

    // Fallback to database
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        slug: true,
        subdomain: true,
        storefrontConfig: true,
        updatedAt: true,
      },
    });

    if (!store) return null;

    const result: CachedStorefront = {
      config: parseStorefrontConfig(store.storefrontConfig, store.name),
      storeId: store.id,
      slug: store.slug,
      subdomain: store.subdomain,
      updatedAt: store.updatedAt,
    };

    // Warm cache
    await StorefrontCache.set(result);

    return result;
  },

  /**
   * Get storefront by slug (with caching)
   */
  async getBySlug(slug: string): Promise<CachedStorefront | null> {
    const cacheKey = CacheKeys.storefrontBySlug(slug);

    // Try cache first
    if (isRedisAvailable()) {
      const cached = await safeRedisOp(async (redis) => {
        const data = await redis.get<string>(cacheKey);
        return data ? JSON.parse(data) : null;
      });

      if (cached) {
        console.log(`[Cache HIT] Storefront by slug: ${slug}`);
        return {
          ...cached,
          updatedAt: new Date(cached.updatedAt),
        };
      }
      console.log(`[Cache MISS] Storefront by slug: ${slug}`);
    }

    // Fallback to database
    const store = await prisma.store.findUnique({
      where: { slug },
      select: {
        id: true,
        name: true,
        slug: true,
        subdomain: true,
        storefrontConfig: true,
        updatedAt: true,
      },
    });

    if (!store) return null;

    const result: CachedStorefront = {
      config: parseStorefrontConfig(store.storefrontConfig, store.name),
      storeId: store.id,
      slug: store.slug,
      subdomain: store.subdomain,
      updatedAt: store.updatedAt,
    };

    // Warm cache
    await StorefrontCache.set(result);

    return result;
  },

  /**
   * Get storefront by subdomain (with caching)
   */
  async getBySubdomain(subdomain: string): Promise<CachedStorefront | null> {
    const cacheKey = CacheKeys.storefrontBySubdomain(subdomain);

    // Try cache first
    if (isRedisAvailable()) {
      const cached = await safeRedisOp(async (redis) => {
        const data = await redis.get<string>(cacheKey);
        return data ? JSON.parse(data) : null;
      });

      if (cached) {
        console.log(`[Cache HIT] Storefront by subdomain: ${subdomain}`);
        return {
          ...cached,
          updatedAt: new Date(cached.updatedAt),
        };
      }
      console.log(`[Cache MISS] Storefront by subdomain: ${subdomain}`);
    }

    // Fallback to database
    const store = await prisma.store.findUnique({
      where: { subdomain },
      select: {
        id: true,
        name: true,
        slug: true,
        subdomain: true,
        storefrontConfig: true,
        updatedAt: true,
      },
    });

    if (!store) return null;

    const result: CachedStorefront = {
      config: parseStorefrontConfig(store.storefrontConfig, store.name),
      storeId: store.id,
      slug: store.slug,
      subdomain: store.subdomain,
      updatedAt: store.updatedAt,
    };

    // Warm cache
    await StorefrontCache.set(result);

    return result;
  },

  /**
   * Set/warm cache for a storefront
   */
  async set(storefront: CachedStorefront): Promise<void> {
    if (!isRedisAvailable()) return;

    const data = JSON.stringify(storefront);
    const ttl = CacheTTL.STOREFRONT;

    await safeRedisOp(async (redis) => {
      const pipeline = redis.pipeline();
      
      // Cache by all possible keys
      pipeline.setex(CacheKeys.storefrontById(storefront.storeId), ttl, data);
      pipeline.setex(CacheKeys.storefrontBySlug(storefront.slug), ttl, data);
      
      if (storefront.subdomain) {
        pipeline.setex(
          CacheKeys.storefrontBySubdomain(storefront.subdomain),
          ttl,
          data
        );
      }
      
      await pipeline.exec();
    });

    console.log(`[Cache WARM] Storefront: ${storefront.storeId}`);
  },

  /**
   * Invalidate cache for a storefront
   */
  async invalidate(
    storeId: string,
    slug?: string,
    subdomain?: string | null
  ): Promise<void> {
    if (!isRedisAvailable()) return;

    const keys = CacheKeys.allStorefrontKeys(
      storeId,
      slug,
      subdomain || undefined
    );

    await safeRedisOp(async (redis) => {
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    });

    console.log(`[Cache INVALIDATE] Storefront: ${storeId}, keys: ${keys.length}`);
  },

  /**
   * Warm cache after publish
   */
  async warmAfterPublish(storeId: string): Promise<void> {
    // Fetch from DB and warm cache
    const storefront = await StorefrontCache.getById(storeId);
    if (storefront) {
      console.log(`[Cache WARM] After publish: ${storeId}`);
    }
  },
};

/**
 * Store lookup cache (subdomain -> storeId mapping)
 * Used by proxy/middleware for fast store resolution
 */
export const StoreLookupCache = {
  /**
   * Get store metadata by subdomain
   */
  async getBySubdomain(subdomain: string): Promise<{ id: string; slug: string } | null> {
    const cacheKey = CacheKeys.storeLookup(subdomain);

    // Try cache first
    if (isRedisAvailable()) {
      const cached = await safeRedisOp(async (redis) => {
        const data = await redis.get<string>(cacheKey);
        return data ? JSON.parse(data) : null;
      });

      if (cached) {
        console.log(`[Cache HIT] Store lookup: ${subdomain}`);
        return cached;
      }
    }

    // Fallback to database
    const store = await prisma.store.findUnique({
      where: { subdomain },
      select: { id: true, slug: true },
    });

    if (!store) return null;

    // Cache for 24 hours (subdomains rarely change)
    if (isRedisAvailable()) {
      await safeRedisOp(async (redis) => {
        await redis.setex(
          cacheKey,
          CacheTTL.STORE_LOOKUP,
          JSON.stringify(store)
        );
      });
    }

    return store;
  },

  /**
   * Invalidate store lookup cache
   */
  async invalidate(subdomain: string): Promise<void> {
    if (!isRedisAvailable()) return;

    await safeRedisOp(async (redis) => {
      await redis.del(CacheKeys.storeLookup(subdomain));
    });

    console.log(`[Cache INVALIDATE] Store lookup: ${subdomain}`);
  },
};
