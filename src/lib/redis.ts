/**
 * Redis/KV Client Singleton
 * 
 * Provides unified interface for caching with Upstash Redis (Vercel KV).
 * Includes graceful fallback when Redis is unavailable.
 */

import { Redis } from '@upstash/redis';

// Environment variables
const REDIS_URL = process.env.KV_REST_API_URL || process.env.REDIS_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.REDIS_TOKEN;

// Redis client instance (lazy initialization)
let redis: Redis | null = null;
let redisAvailable = false;

/**
 * Initialize Redis client
 */
function initializeRedis(): Redis | null {
  if (redis) return redis;

  if (!REDIS_URL || !REDIS_TOKEN) {
    console.warn('[Redis] Missing credentials. Caching disabled.');
    console.warn('[Redis] Set KV_REST_API_URL and KV_REST_API_TOKEN environment variables.');
    return null;
  }

  try {
    redis = new Redis({
      url: REDIS_URL,
      token: REDIS_TOKEN,
    });
    redisAvailable = true;
    console.log('[Redis] Client initialized successfully');
    return redis;
  } catch (error) {
    console.error('[Redis] Initialization failed:', error);
    return null;
  }
}

/**
 * Get Redis client (with lazy initialization)
 */
export function getRedisClient(): Redis | null {
  if (!redis && !redisAvailable) {
    return initializeRedis();
  }
  return redis;
}

/**
 * Check if Redis is available
 */
export function isRedisAvailable(): boolean {
  return redisAvailable && redis !== null;
}

/**
 * Safe Redis operation wrapper
 * Returns null on error instead of throwing
 */
export async function safeRedisOp<T>(
  operation: (client: Redis) => Promise<T>
): Promise<T | null> {
  const client = getRedisClient();
  
  if (!client) {
    return null; // Redis not available
  }

  try {
    return await operation(client);
  } catch (error) {
    console.error('[Redis] Operation failed:', error);
    return null;
  }
}

/**
 * Health check
 */
export async function checkRedisHealth(): Promise<boolean> {
  const client = getRedisClient();
  if (!client) return false;

  try {
    await client.ping();
    return true;
  } catch (error) {
    console.error('[Redis] Health check failed:', error);
    return false;
  }
}

// Export singleton instance
export default getRedisClient();
