/**
 * useApiQuery Hook - Enhanced with Request Deduplication & Caching
 * 
 * Prevents duplicate API calls when multiple components request the same data.
 * Uses a module-level cache and in-flight request tracking.
 * 
 * @module hooks/useApiQuery
 * 
 * Key Features:
 * - Request deduplication: Same URL = single fetch, shared response
 * - Cache with configurable staleTime: Serve cached data without refetching
 * - Background revalidation: Fetch fresh data while showing cached data
 * - Cross-component sharing: All components see the same cached data
 * 
 * @example
 * ```tsx
 * // Multiple components calling this = ONE network request
 * const { data, loading } = useApiQuery<Store[]>({
 *   url: '/api/stores',
 *   staleTime: 60000, // Data fresh for 1 minute
 * });
 * 
 * // Force refetch
 * const { refetch } = useApiQuery<Store[]>({ url: '/api/stores' });
 * await refetch();
 * 
 * // Invalidate cache globally
 * import { invalidateQueries } from '@/hooks/useApiQuery';
 * invalidateQueries('/api/stores');
 * ```
 */

'use client';

import { useState, useEffect, useCallback, useRef, useSyncExternalStore } from 'react';

// ============================================
// GLOBAL CACHE & IN-FLIGHT REQUEST TRACKING
// ============================================

/**
 * MEMORY IMPLICATIONS & CACHE MANAGEMENT
 * 
 * This module uses a module-level cache (singleton pattern) that persists
 * for the lifetime of the JavaScript runtime. Important considerations:
 * 
 * 1. Memory Growth: Each unique API URL creates a cache entry. With many
 *    dynamic routes (e.g., /api/products/[id]), the cache could grow unbounded.
 * 
 * 2. LRU Eviction: An LRU (Least Recently Used) eviction policy is implemented
 *    with MAX_CACHE_SIZE entries. When exceeded, oldest entries are removed.
 * 
 * 3. TTL Expiration: Cache entries have a configurable cacheTime (default 5min).
 *    Expired entries are cleaned up periodically and on access.
 * 
 * 4. Server vs Client: On the server (SSR), a new Map is returned by
 *    getServerSnapshot() to avoid sharing state across requests.
 * 
 * For production applications with heavy traffic, consider:
 * - Reducing MAX_CACHE_SIZE for memory-constrained environments
 * - Using external caching solutions (Redis) for shared state
 * - Implementing cache warming strategies for critical data
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
  lastAccessed: number; // For LRU tracking
}

interface InFlightRequest {
  promise: Promise<unknown>;
  abortController: AbortController;
}

// Module-level singletons (shared across all hook instances)
const cache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, InFlightRequest>();
const subscribers = new Set<() => void>();

// Cache configuration defaults
const DEFAULT_CACHE_TIME = 5 * 60 * 1000; // 5 minutes
const DEFAULT_STALE_TIME = 30 * 1000;     // 30 seconds
const MAX_CACHE_SIZE = 100;               // Maximum cache entries before LRU eviction

/**
 * Evict least recently used entries when cache exceeds MAX_CACHE_SIZE
 */
function evictLRUEntries() {
  if (cache.size <= MAX_CACHE_SIZE) return;
  
  // Sort entries by lastAccessed timestamp (oldest first)
  const entries = Array.from(cache.entries())
    .sort((a, b) => a[1].lastAccessed - b[1].lastAccessed);
  
  // Remove oldest entries until we're at 80% capacity
  const targetSize = Math.floor(MAX_CACHE_SIZE * 0.8);
  const entriesToRemove = entries.slice(0, cache.size - targetSize);
  
  for (const [key] of entriesToRemove) {
    cache.delete(key);
  }
}

/**
 * Clean up expired entries periodically
 */
function cleanupExpiredEntries() {
  const now = Date.now();
  for (const [key, entry] of cache.entries()) {
    if (now > entry.expiresAt) {
      cache.delete(key);
    }
  }
}

// Cleanup interval ID for potential teardown in test environments
let cleanupIntervalId: ReturnType<typeof setInterval> | null = null;

// Use a more conservative cleanup interval in production to reduce CPU overhead.
// Keep the original 60s interval in non-production for faster feedback during development.
// Note: The defensive check for `process` is needed because this code runs in the browser
// where `process` is not defined natively (Next.js polyfills it during build).
const CLEANUP_INTERVAL_MS =
  typeof process !== 'undefined' && process.env?.NODE_ENV === 'production'
    ? 5 * 60 * 1000 // 5 minutes in production
    : 60 * 1000;    // 60 seconds in development/test

// Run cleanup on a fixed interval (client-side only)
if (typeof window !== 'undefined') {
  cleanupIntervalId = setInterval(cleanupExpiredEntries, CLEANUP_INTERVAL_MS);
}

/**
 * Stop the automatic cache cleanup interval.
 * Useful for test environments to prevent memory leaks.
 */
export function stopCacheCleanup() {
  if (cleanupIntervalId !== null) {
    clearInterval(cleanupIntervalId);
    cleanupIntervalId = null;
  }
}

function notifySubscribers() {
  subscribers.forEach(cb => cb());
}

function getCacheSnapshot() {
  return cache;
}

// Memoize server snapshot to prevent infinite loop in useSyncExternalStore
const serverSnapshot = new Map<string, CacheEntry<unknown>>();
function getServerSnapshot() {
  return serverSnapshot;
}

// ============================================
// CACHE KEY BUILDER
// ============================================

function getCacheKey(url: string, params?: Record<string, string | number | boolean | undefined | null>): string {
  if (!params) return url;
  
  const searchParams = new URLSearchParams();
  Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b)) // Consistent ordering
    .forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    });
  
  const queryString = searchParams.toString();
  return queryString ? `${url}?${queryString}` : url;
}

// ============================================
// TYPES
// ============================================

export interface ApiQueryConfig {
  /** The API endpoint URL */
  url: string;
  /** Query parameters to append to the URL */
  params?: Record<string, string | number | boolean | undefined | null>;
  /** HTTP method (default: 'GET') */
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Request body for POST/PUT/PATCH requests */
  body?: unknown;
  /** Additional fetch options */
  options?: RequestInit;
  /** Whether to automatically fetch on mount (default: true) */
  enabled?: boolean;
  /** Dependencies array - refetch when these values change */
  dependencies?: unknown[];
  /** Callback when fetch succeeds */
  onSuccess?: (data: unknown) => void;
  /** Callback when fetch fails */
  onError?: (error: string) => void;
  
  // Caching options (optional - have sensible defaults)
  /** How long to keep data in cache (ms). Default: 5 minutes */
  cacheTime?: number;
  /** How long until data is considered stale (ms). Default: 30 seconds */
  staleTime?: number;
  /** Enable request deduplication (default: true) */
  dedupe?: boolean;
  /** Skip cache and always fetch fresh data */
  skipCache?: boolean;
}

export interface ApiQueryResult<T> {
  /** The fetched data */
  data: T | null;
  /** Loading state (initial fetch, no cached data) */
  loading: boolean;
  /** Error message if fetch failed */
  error: string | null;
  /** Manually trigger a refetch (invalidates cache first) */
  refetch: () => Promise<T | null>;
  /** Clear the current error */
  clearError: () => void;
  /** Reset the query to initial state */
  reset: () => void;
}

// ============================================
// DEDUPLICATION FETCH LOGIC
// ============================================

async function fetchWithDeduplication<T>(
  cacheKey: string,
  fetchFn: (signal: AbortSignal) => Promise<T>,
  options: { cacheTime: number; dedupe: boolean }
): Promise<T> {
  const { cacheTime, dedupe } = options;
  const now = Date.now();
  
  // 1. Check for in-flight request (deduplication)
  if (dedupe) {
    const inFlight = inFlightRequests.get(cacheKey);
    if (inFlight) {
      // Wait for existing request to complete
      return inFlight.promise as Promise<T>;
    }
  }
  
  // 2. Create new request with AbortController
  const abortController = new AbortController();
  const promise = fetchFn(abortController.signal);
  
  if (dedupe) {
    inFlightRequests.set(cacheKey, { 
      promise, 
      abortController,
    });
  }
  
  try {
    const data = await promise;
    
    // Update cache with LRU tracking
    cache.set(cacheKey, {
      data,
      timestamp: now,
      expiresAt: now + cacheTime,
      lastAccessed: now,
    });
    
    // Evict old entries if cache is too large
    evictLRUEntries();
    
    notifySubscribers();
    return data;
  } finally {
    // Remove from in-flight regardless of success/failure
    inFlightRequests.delete(cacheKey);
  }
}

// ============================================
// MAIN HOOK
// ============================================

/**
 * Hook for fetching data from API endpoints with request deduplication
 * 
 * @template T - The expected response data type
 * @param config - Configuration object for the API query
 * @returns Object containing data, loading state, error, and control functions
 */
export function useApiQuery<T = unknown>(config: ApiQueryConfig): ApiQueryResult<T> {
  const {
    url,
    params,
    method = 'GET',
    body,
    options = {},
    enabled = true,
    dependencies = [],
    onSuccess,
    onError,
    cacheTime = DEFAULT_CACHE_TIME,
    staleTime = DEFAULT_STALE_TIME,
    dedupe = true,
    skipCache = false,
  } = config;

  const cacheKey = getCacheKey(url, params);
  const [error, setError] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const isMounted = useRef(true);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  
  // Keep callbacks up to date without causing re-renders
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);
  
  // Subscribe to cache changes for reactivity
  const cacheMap = useSyncExternalStore(
    useCallback((callback) => {
      subscribers.add(callback);
      return () => subscribers.delete(callback);
    }, []),
    getCacheSnapshot,
    getServerSnapshot
  );
  
  const cachedEntry = cacheMap.get(cacheKey) as CacheEntry<T> | undefined;
  
  // Update lastAccessed time for LRU tracking when cache is accessed
  if (cachedEntry) {
    cachedEntry.lastAccessed = Date.now();
  }
  
  const data = cachedEntry?.data ?? null;
  const now = Date.now();
  const isStale = !cachedEntry || now > cachedEntry.timestamp + staleTime;
  const isExpired = !cachedEntry || now > cachedEntry.expiresAt;
  
  // Loading state: fetching AND no cached data to show
  const loading = isFetching && !cachedEntry;

  const fetchData = useCallback(async (force = false): Promise<T | null> => {
    // Skip if not enabled
    if (!enabled) return null;
    
    // Check cache first (unless forced or skipCache)
    if (!force && !skipCache && cachedEntry && !isExpired) {
      // If we have valid cached data and it's not stale, use it
      if (!isStale) {
        return cachedEntry.data;
      }
    }
    
    setIsFetching(true);
    setError(null);
    
    try {
      const result = await fetchWithDeduplication<T>(
        cacheKey,
        async (signal) => {
          const fullUrl = getCacheKey(url, params);
          
          const fetchOptions: RequestInit = { 
            method, 
            signal,
            credentials: 'include', // Include cookies for session auth
            ...options,
          };
          
          if (body && ['POST', 'PUT', 'PATCH'].includes(method)) {
            fetchOptions.headers = {
              'Content-Type': 'application/json',
              ...options.headers,
            };
            fetchOptions.body = JSON.stringify(body);
          }
          
          const response = await fetch(fullUrl, fetchOptions);
          
          if (!response.ok) {
            let errorMessage = `Request failed with status ${response.status}`;
            try {
              const errorData = await response.json();
              errorMessage = errorData.error || errorData.message || errorMessage;
            } catch {
              errorMessage = response.statusText || errorMessage;
            }
            throw new Error(errorMessage);
          }
          
          // Handle empty responses
          const contentType = response.headers.get('content-type');
          if (!contentType?.includes('application/json')) {
            return null as T;
          }
          
          return response.json();
        },
        { cacheTime, dedupe }
      );
      
      if (isMounted.current && result) {
        onSuccessRef.current?.(result);
      }
      
      return result;
    } catch (err) {
      // Handle abort
      if (err instanceof Error && err.name === 'AbortError') {
        return null;
      }
      
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      if (isMounted.current) {
        setError(errorMessage);
        onErrorRef.current?.(errorMessage);
      }
      return null;
    } finally {
      if (isMounted.current) {
        setIsFetching(false);
      }
    }
  }, [url, params, method, body, options, enabled, cacheKey, cacheTime, dedupe, skipCache, cachedEntry, isStale, isExpired]);

  const invalidate = useCallback(() => {
    cache.delete(cacheKey);
    // Cancel any in-flight request
    const inFlight = inFlightRequests.get(cacheKey);
    if (inFlight) {
      inFlight.abortController.abort();
      inFlightRequests.delete(cacheKey);
    }
    notifySubscribers();
  }, [cacheKey]);

  const refetch = useCallback(async (): Promise<T | null> => {
    invalidate();
    return fetchData(true);
  }, [invalidate, fetchData]);

  const reset = useCallback(() => {
    invalidate();
    setError(null);
    setIsFetching(false);
  }, [invalidate]);

  const clearError = useCallback(() => setError(null), []);

  // Auto-fetch on mount and dependency changes
  useEffect(() => {
    isMounted.current = true;
    
    if (enabled) {
      // Fetch if data is missing or stale
      if (!cachedEntry || isStale) {
        fetchData();
      }
    }
    
    return () => {
      isMounted.current = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, cacheKey, ...dependencies]);

  return {
    data,
    loading,
    error,
    refetch,
    clearError,
    reset,
  };
}

// ============================================
// GLOBAL CACHE UTILITIES
// ============================================

// Memoized regex cache to avoid recompiling on every invalidateQueries call
const regexCache = new Map<string, RegExp>();

function getPathRegex(pattern: string): RegExp {
  let regex = regexCache.get(pattern);
  if (!regex) {
    const escapedPattern = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    regex = new RegExp(`^${escapedPattern}(?:\\?|/|$)`);
    regexCache.set(pattern, regex);
    
    // Limit regex cache size to prevent unbounded growth
    if (regexCache.size > 50) {
      const firstKey = regexCache.keys().next().value;
      if (firstKey) regexCache.delete(firstKey);
    }
  }
  return regex;
}

/**
 * Invalidate cached queries matching a pattern
 * 
 * @param pattern - URL, pattern string, or RegExp to match against cache keys
 * 
 * Pattern Matching Behavior:
 * - undefined/null: Clears ALL cache entries
 * - Exact string: Matches the exact URL only
 * - String with wildcard (*): Use RegExp for flexible matching
 * - RegExp: Full regex matching against cache keys
 * 
 * URL Matching Rules (for string patterns):
 * - Exact match: `/api/stores` matches only `/api/stores`
 * - Query params: `/api/stores` also matches `/api/stores?page=1`
 * - Sub-paths: `/api/stores` also matches `/api/stores/123`
 * - DOES NOT match similar prefixes like `/api/stores-backup`
 * 
 * @example
 * ```typescript
 * // Clear all cache
 * invalidateQueries();
 * 
 * // Exact URL + variants with query params or sub-paths
 * invalidateQueries('/api/stores');  // Matches /api/stores, /api/stores?page=1, /api/stores/123
 * 
 * // Use RegExp for complex patterns
 * invalidateQueries(/\/api\/stores\/[a-z0-9-]+/);  // Matches store detail pages
 * ```
 */
export function invalidateQueries(pattern?: string | RegExp) {
  if (!pattern) {
    cache.clear();
    // Cancel all in-flight requests
    for (const [, { abortController }] of inFlightRequests) {
      abortController.abort();
    }
    inFlightRequests.clear();
  } else if (typeof pattern === 'string') {
    // Invalidate exact match, query param variants, and sub-paths
    // Uses memoized regex to ensure we only match exact path segments
    // e.g., '/api/stores' should NOT match '/api/stores-backup'
    const pathRegex = getPathRegex(pattern);
    
    for (const key of cache.keys()) {
      if (key === pattern || pathRegex.test(key)) {
        cache.delete(key);
      }
    }
    
    // Also check in-flight requests
    for (const [key, { abortController }] of inFlightRequests) {
      if (key === pattern || pathRegex.test(key)) {
        abortController.abort();
        inFlightRequests.delete(key);
      }
    }
  } else {
    // Invalidate all matching pattern (RegExp)
    for (const key of cache.keys()) {
      if (pattern.test(key)) {
        cache.delete(key);
      }
    }
    for (const [key, { abortController }] of inFlightRequests) {
      if (pattern.test(key)) {
        abortController.abort();
        inFlightRequests.delete(key);
      }
    }
  }
  notifySubscribers();
}

/**
 * Prefetch a query and populate the cache
 */
export async function prefetchQuery<T>(
  url: string, 
  params?: Record<string, string | number | boolean | undefined | null>,
  options?: { cacheTime?: number }
): Promise<T | null> {
  const cacheKey = getCacheKey(url, params);
  const cacheTime = options?.cacheTime ?? DEFAULT_CACHE_TIME;
  
  try {
    return await fetchWithDeduplication<T>(
      cacheKey,
      async () => {
        const response = await fetch(cacheKey);
        if (!response.ok) throw new Error('Prefetch failed');
        return response.json();
      },
      { cacheTime, dedupe: true }
    );
  } catch {
    return null;
  }
}

/**
 * Get current cache size for debugging
 */
export function getCacheStats() {
  return {
    cacheSize: cache.size,
    inFlightRequests: inFlightRequests.size,
    keys: Array.from(cache.keys()),
  };
}

// ============================================
// MUTATION HOOK
// ============================================

/**
 * Configuration for useApiMutation hook
 */
export interface ApiMutationConfig<TData, _TVariables> {
  /** HTTP method for the mutation */
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  /** Callback when mutation succeeds */
  onSuccess?: (data: TData) => void;
  /** Callback when mutation fails */
  onError?: (error: string) => void;
  /** Additional fetch options */
  options?: RequestInit;
}

export interface ApiMutationResult<TData, TVariables> {
  /** Execute the mutation */
  mutate: (url: string, variables?: TVariables) => Promise<TData | null>;
  /** Whether the mutation is currently executing */
  loading: boolean;
  /** Error message if mutation failed */
  error: string | null;
  /** Response data from successful mutation */
  data: TData | null;
  /** Reset the mutation state */
  reset: () => void;
}

/**
 * Hook for performing API mutations (POST, PATCH, PUT, DELETE)
 * 
 * @template TData - The expected response data type
 * @template TVariables - The type of variables to send in the request body
 * @param config - Configuration for the mutation
 * @returns Object containing mutate function, loading state, error, and data
 * 
 * @example
 * ```tsx
 * const updateMutation = useApiMutation<User, { name: string }>({
 *   method: 'PATCH',
 *   onSuccess: (user) => {
 *     toast.success('User updated');
 *   },
 *   onError: (error) => {
 *     toast.error(error);
 *   },
 * });
 * 
 * // Execute the mutation
 * updateMutation.mutate('/api/users/123', { name: 'New Name' });
 * ```
 */
export function useApiMutation<TData = unknown, TVariables = unknown>(
  config: ApiMutationConfig<TData, TVariables>
): ApiMutationResult<TData, TVariables> {
  const { method, onSuccess, onError, options = {} } = config;
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<TData | null>(null);
  
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  
  // Keep callbacks up to date without causing re-renders
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);
  
  const mutate = useCallback(async (url: string, variables?: TVariables): Promise<TData | null> => {
    setLoading(true);
    setError(null);
    
    try {
      const fetchOptions: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      };
      
      // Only add body for non-DELETE requests or if variables are provided
      if (variables !== undefined && method !== 'DELETE') {
        fetchOptions.body = JSON.stringify(variables);
      }
      
      const response = await fetch(url, fetchOptions);
      
      // Try to parse response as JSON
      let responseData: TData | null = null;
      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        responseData = await response.json();
      }
      
      if (!response.ok) {
        const errorMessage = (responseData as { error?: string } | null)?.error 
          || `Request failed with status ${response.status}`;
        throw new Error(errorMessage);
      }
      
      setData(responseData);
      onSuccessRef.current?.(responseData as TData);
      return responseData;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      onErrorRef.current?.(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, [method, options]);
  
  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
  }, []);
  
  return {
    mutate,
    loading,
    error,
    data,
    reset,
  };
}
