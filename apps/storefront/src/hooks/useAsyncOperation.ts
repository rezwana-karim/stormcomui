/**
 * useAsyncOperation Hook
 * 
 * Generic hook for managing async operation states (loading, error, success).
 * Eliminates duplicate loading/error state management found in 30+ components.
 * 
 * @module hooks/useAsyncOperation
 * 
 * @example
 * ```tsx
 * const { execute, loading, error, clearError } = useAsyncOperation();
 * 
 * const handleSubmit = async () => {
 *   const result = await execute(async () => {
 *     const response = await fetch('/api/data');
 *     return response.json();
 *   });
 *   
 *   if (result) {
 *     // Success - result contains the data
 *   }
 * };
 * ```
 */

'use client';

import { useState, useCallback } from 'react';

export interface AsyncOperationState {
  /** Indicates if the operation is currently running */
  loading: boolean;
  /** Error message if the operation failed */
  error: string | null;
}

export interface AsyncOperationResult<T> extends AsyncOperationState {
  /** Execute an async operation with automatic loading/error handling */
  execute: (operation: () => Promise<T>) => Promise<T | null>;
  /** Clear the current error state */
  clearError: () => void;
  /** Reset the hook to initial state */
  reset: () => void;
}

/**
 * Hook for managing async operations with loading and error states
 * 
 * @template T - The return type of the async operation
 * @returns Object containing execute function, loading state, error state, and helper functions
 */
export function useAsyncOperation<T = unknown>(): AsyncOperationResult<T> {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(async (operation: () => Promise<T>): Promise<T | null> => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await operation();
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
  }, []);

  return {
    execute,
    loading,
    error,
    clearError,
    reset,
  };
}

