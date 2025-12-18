/**
 * useApiQuery Hook
 * 
 * Reusable hook for fetching data from API endpoints with loading/error handling.
 * Combines useAsyncOperation with common API fetch patterns found in 20+ components.
 * 
 * @module hooks/useApiQuery
 * 
 * @example
 * ```tsx
 * const { data, loading, error, refetch } = useApiQuery<Product[]>({
 *   url: '/api/products',
 *   params: { storeId, status: 'ACTIVE' },
 *   enabled: !!storeId,
 * });
 * 
 * // Refetch manually
 * await refetch();
 * ```
 */

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAsyncOperation } from './useAsyncOperation';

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
}

export interface ApiQueryResult<T> {
  /** The fetched data */
  data: T | null;
  /** Loading state */
  loading: boolean;
  /** Error message if fetch failed */
  error: string | null;
  /** Manually trigger a refetch */
  refetch: () => Promise<T | null>;
  /** Clear the current error */
  clearError: () => void;
  /** Reset the query to initial state */
  reset: () => void;
}

/**
 * Hook for fetching data from API endpoints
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
  } = config;

  const [data, setData] = useState<T | null>(null);
  const { execute, loading, error, clearError, reset: resetAsync } = useAsyncOperation<T>();
  
  // Track if component is mounted to prevent state updates after unmount
  const isMounted = useRef(true);

  const buildUrl = useCallback((baseUrl: string, queryParams?: Record<string, string | number | boolean | undefined | null>) => {
    if (!queryParams) return baseUrl;
    
    const searchParams = new URLSearchParams();
    Object.entries(queryParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    
    const queryString = searchParams.toString();
    return queryString ? `${baseUrl}?${queryString}` : baseUrl;
  }, []);

  const fetchData = useCallback(async (): Promise<T | null> => {
    const fullUrl = buildUrl(url, params);
    
    const fetchOptions: RequestInit = {
      method,
      ...options,
    };

    if (body && ['POST', 'PUT', 'PATCH'].includes(method)) {
      fetchOptions.headers = {
        'Content-Type': 'application/json',
        ...options.headers,
      };
      fetchOptions.body = JSON.stringify(body);
    }

    const result = await execute(async () => {
      const response = await fetch(fullUrl, fetchOptions);
      
      if (!response.ok) {
        // Try to extract error message from response
        let errorMessage = `Request failed with status ${response.status}`;
        try {
          const errorData = await response.json();
          if (errorData.error) {
            errorMessage = errorData.error;
          } else if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch {
          // If response is not JSON, use status text
          errorMessage = response.statusText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      // Handle empty responses (204 No Content, etc.)
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        return null as T;
      }

      return response.json();
    });

    if (isMounted.current) {
      setData(result);
      
      if (result) {
        onSuccess?.(result);
      } else if (error) {
        onError?.(error);
      }
    }

    return result;
  }, [url, params, method, body, options, execute, buildUrl, onSuccess, onError, error]);

  const refetch = useCallback(async (): Promise<T | null> => {
    return fetchData();
  }, [fetchData]);

  const reset = useCallback(() => {
    setData(null);
    resetAsync();
  }, [resetAsync]);

  // Auto-fetch on mount and when dependencies change
  useEffect(() => {
    if (enabled) {
      fetchData();
    }
    
    return () => {
      isMounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...dependencies]);

  // Reset mounted flag on mount
  useEffect(() => {
    isMounted.current = true;
  }, []);

  return {
    data,
    loading,
    error,
    refetch,
    clearError,
    reset,
  };
}
