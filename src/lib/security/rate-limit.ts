/**
 * Rate Limiting Module
 * 
 * Provides rate limiting for API routes and Server Actions
 * to prevent abuse and ensure fair usage.
 * 
 * Uses in-memory storage for development and can be extended
 * to use Redis (Upstash) for production.
 * 
 * @module security/rate-limit
 */

import { headers } from 'next/headers';

/**
 * Rate limit configuration
 */
interface RateLimitConfig {
  /** Maximum number of requests allowed in the window */
  limit: number;
  /** Time window in milliseconds */
  windowMs: number;
  /** Identifier for this limiter (for logging) */
  name?: string;
}

/**
 * Rate limit result
 */
interface RateLimitResult {
  /** Whether the request is allowed */
  success: boolean;
  /** Maximum requests allowed */
  limit: number;
  /** Remaining requests in window */
  remaining: number;
  /** Unix timestamp when window resets */
  reset: number;
  /** Time until reset in seconds */
  retryAfter?: number;
}

/**
 * In-memory rate limit store
 * In production, replace with Redis/Upstash for distributed rate limiting
 */
class InMemoryRateLimitStore {
  private store: Map<string, { count: number; resetAt: number }> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;
  
  constructor() {
    // Cleanup expired entries every minute
    if (typeof setInterval !== 'undefined') {
      this.cleanupInterval = setInterval(() => this.cleanup(), 60000);
    }
  }
  
  async increment(key: string, windowMs: number): Promise<{ count: number; resetAt: number }> {
    const now = Date.now();
    const existing = this.store.get(key);
    
    if (!existing || existing.resetAt < now) {
      // New window
      const entry = { count: 1, resetAt: now + windowMs };
      this.store.set(key, entry);
      return entry;
    }
    
    // Increment existing
    existing.count++;
    return existing;
  }
  
  private cleanup(): void {
    const now = Date.now();
    for (const [key, value] of this.store.entries()) {
      if (value.resetAt < now) {
        this.store.delete(key);
      }
    }
  }
  
  dispose(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.store.clear();
  }
}

// Global store instance
const store = new InMemoryRateLimitStore();

/**
 * Predefined rate limit configurations
 */
export const RATE_LIMITS = {
  /** General API: 100 requests per 15 minutes */
  api: {
    limit: 100,
    windowMs: 15 * 60 * 1000,
    name: 'api',
  },
  
  /** Authentication: 5 attempts per 15 minutes */
  auth: {
    limit: 5,
    windowMs: 15 * 60 * 1000,
    name: 'auth',
  },
  
  /** Order creation: 10 per hour per user */
  orders: {
    limit: 10,
    windowMs: 60 * 60 * 1000,
    name: 'orders',
  },
  
  /** Sensitive operations: 3 per hour */
  sensitive: {
    limit: 3,
    windowMs: 60 * 60 * 1000,
    name: 'sensitive',
  },
  
  /** Password reset: 3 per hour */
  passwordReset: {
    limit: 3,
    windowMs: 60 * 60 * 1000,
    name: 'password-reset',
  },
  
  /** Search: 30 per minute */
  search: {
    limit: 30,
    windowMs: 60 * 1000,
    name: 'search',
  },
  
  /** File uploads: 10 per hour */
  upload: {
    limit: 10,
    windowMs: 60 * 60 * 1000,
    name: 'upload',
  },
  
  /** Webhooks: 100 per minute */
  webhook: {
    limit: 100,
    windowMs: 60 * 1000,
    name: 'webhook',
  },
} as const;

/**
 * Get client identifier from request
 * 
 * Uses authenticated user ID if available, otherwise falls back to IP.
 * Add x-user-id header from auth middleware for user-based limiting.
 */
export async function getClientIdentifier(): Promise<string> {
  const headersList = await headers();
  
  // Prefer authenticated user ID (set by auth middleware)
  const userId = headersList.get('x-user-id');
  if (userId) {
    return `user:${userId}`;
  }
  
  // Fall back to IP address
  const forwarded = headersList.get('x-forwarded-for');
  const realIp = headersList.get('x-real-ip');
  const ip = forwarded?.split(',')[0]?.trim() || realIp || 'unknown';
  
  return `ip:${ip}`;
}

/**
 * Check rate limit for a request
 * 
 * @param type - Predefined rate limit type or custom config
 * @param identifier - Optional custom identifier (defaults to IP/user)
 * @returns Rate limit result
 * 
 * @example
 * const result = await checkRateLimit('api');
 * if (!result.success) {
 *   return new Response('Too many requests', { status: 429 });
 * }
 */
export async function checkRateLimit(
  type: keyof typeof RATE_LIMITS | RateLimitConfig,
  identifier?: string
): Promise<RateLimitResult> {
  const config = typeof type === 'string' ? RATE_LIMITS[type] : type;
  const id = identifier ?? await getClientIdentifier();
  
  // Create unique key for this rate limit
  const key = `ratelimit:${config.name ?? 'custom'}:${id}`;
  
  const { count, resetAt } = await store.increment(key, config.windowMs);
  
  const remaining = Math.max(0, config.limit - count);
  const success = count <= config.limit;
  
  return {
    success,
    limit: config.limit,
    remaining,
    reset: resetAt,
    retryAfter: success ? undefined : Math.ceil((resetAt - Date.now()) / 1000),
  };
}

/**
 * Rate limit error
 */
export class RateLimitError extends Error {
  public readonly retryAfter: number;
  public readonly limit: number;
  public readonly reset: number;
  
  constructor(result: RateLimitResult) {
    super(`Rate limit exceeded. Try again in ${result.retryAfter} seconds.`);
    this.name = 'RateLimitError';
    this.retryAfter = result.retryAfter ?? 0;
    this.limit = result.limit;
    this.reset = result.reset;
  }
}

/**
 * Require rate limit to pass - throws if exceeded
 * 
 * @example
 * export async function sendPasswordReset(email: string) {
 *   await requireRateLimit('passwordReset');
 *   // ... send email
 * }
 */
export async function requireRateLimit(
  type: keyof typeof RATE_LIMITS | RateLimitConfig,
  identifier?: string
): Promise<RateLimitResult> {
  const result = await checkRateLimit(type, identifier);
  
  if (!result.success) {
    throw new RateLimitError(result);
  }
  
  return result;
}

/**
 * Get rate limit headers for response
 * 
 * Standard headers for communicating rate limit status to clients.
 */
export function getRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': result.limit.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': result.reset.toString(),
  };
  
  if (!result.success && result.retryAfter) {
    headers['Retry-After'] = result.retryAfter.toString();
  }
  
  return headers;
}

/**
 * Rate limiting middleware for API routes
 * 
 * @example
 * export const POST = withRateLimit('auth', async (request) => {
 *   // Handler logic - rate limit already checked
 * });
 */
export function withRateLimit<T>(
  type: keyof typeof RATE_LIMITS | RateLimitConfig,
  handler: (request: Request) => Promise<T>
): (request: Request) => Promise<T | Response> {
  return async (request: Request) => {
    const result = await checkRateLimit(type);
    
    if (!result.success) {
      return new Response(
        JSON.stringify({
          error: 'Too many requests',
          retryAfter: result.retryAfter,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            ...getRateLimitHeaders(result),
          },
        }
      );
    }
    
    return handler(request);
  };
}

/**
 * Higher-order function for Server Actions with rate limiting
 * 
 * @example
 * export const createOrder = withRateLimitAction('orders', async (data: OrderData) => {
 *   // Action logic - rate limit already checked
 * });
 */
export function withRateLimitAction<TArgs extends unknown[], TResult>(
  type: keyof typeof RATE_LIMITS | RateLimitConfig,
  action: (...args: TArgs) => Promise<TResult>
): (...args: TArgs) => Promise<TResult> {
  return async (...args: TArgs) => {
    await requireRateLimit(type);
    return action(...args);
  };
}

/**
 * Combined rate limit check for multiple limiters
 * 
 * All limiters must pass for the request to be allowed.
 * 
 * @example
 * const result = await checkMultipleRateLimits(['api', 'auth']);
 */
export async function checkMultipleRateLimits(
  types: (keyof typeof RATE_LIMITS | RateLimitConfig)[],
  identifier?: string
): Promise<RateLimitResult> {
  const results = await Promise.all(
    types.map(type => checkRateLimit(type, identifier))
  );
  
  // Find the most restrictive result (lowest remaining)
  const mostRestrictive = results.reduce((a, b) => 
    a.remaining <= b.remaining ? a : b
  );
  
  // All must pass
  const success = results.every(r => r.success);
  
  return {
    ...mostRestrictive,
    success,
  };
}

