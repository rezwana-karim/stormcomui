/**
 * usePagination Hook
 * 
 * Reusable hook for managing pagination state across table components.
 * Eliminates duplicate pagination state logic found in 10+ components.
 * 
 * @module hooks/usePagination
 * 
 * @example
 * ```tsx
 * const { page, perPage, total, totalPages, setPage, setPerPage, updatePagination, reset } = 
 *   usePagination({ initialPerPage: 25 });
 * 
 * // Update after fetching data
 * updatePagination({ total: 100, totalPages: 4 });
 * 
 * // Navigate pages
 * setPage(2);
 * ```
 */

'use client';

import { useState, useCallback } from 'react';

export interface PaginationState {
  /** Current page number (1-indexed) */
  page: number;
  /** Number of items per page */
  perPage: number;
  /** Total number of items across all pages */
  total: number;
  /** Total number of pages */
  totalPages: number;
}

export interface PaginationConfig {
  /** Initial page number (default: 1) */
  initialPage?: number;
  /** Initial items per page (default: 10) */
  initialPerPage?: number;
}

export interface PaginationResult extends PaginationState {
  /** Set the current page number */
  setPage: (page: number) => void;
  /** Set the number of items per page */
  setPerPage: (perPage: number) => void;
  /** Update pagination metadata (total, totalPages) */
  updatePagination: (meta: Partial<Pick<PaginationState, 'total' | 'totalPages'>>) => void;
  /** Go to the next page if available */
  nextPage: () => void;
  /** Go to the previous page if available */
  previousPage: () => void;
  /** Check if there is a next page */
  hasNextPage: boolean;
  /** Check if there is a previous page */
  hasPreviousPage: boolean;
  /** Reset pagination to initial state */
  reset: () => void;
  /** Get range of items being displayed (e.g., "1-10 of 100") */
  getDisplayRange: () => { start: number; end: number };
}

/**
 * Hook for managing pagination state
 * 
 * @param config - Configuration object for initial pagination state
 * @returns Pagination state and control functions
 */
export function usePagination(config: PaginationConfig = {}): PaginationResult {
  const { initialPage = 1, initialPerPage = 10 } = config;

  const [page, setPageState] = useState(initialPage);
  const [perPage, setPerPageState] = useState(initialPerPage);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const setPage = useCallback((newPage: number) => {
    setPageState(Math.max(1, newPage));
  }, []);

  const setPerPage = useCallback((newPerPage: number) => {
    setPerPageState(newPerPage);
    // Reset to first page when changing items per page
    setPageState(1);
  }, []);

  const updatePagination = useCallback((meta: Partial<Pick<PaginationState, 'total' | 'totalPages'>>) => {
    if (meta.total !== undefined) {
      setTotal(meta.total);
    }
    if (meta.totalPages !== undefined) {
      setTotalPages(meta.totalPages);
    }
  }, []);

  const nextPage = useCallback(() => {
    setPageState((prev) => Math.min(totalPages, prev + 1));
  }, [totalPages]);

  const previousPage = useCallback(() => {
    setPageState((prev) => Math.max(1, prev - 1));
  }, []);

  const reset = useCallback(() => {
    setPageState(initialPage);
    setPerPageState(initialPerPage);
    setTotal(0);
    setTotalPages(0);
  }, [initialPage, initialPerPage]);

  const getDisplayRange = useCallback(() => {
    const start = (page - 1) * perPage + 1;
    const end = Math.min(page * perPage, total);
    return { start, end };
  }, [page, perPage, total]);

  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  return {
    page,
    perPage,
    total,
    totalPages,
    setPage,
    setPerPage,
    updatePagination,
    nextPage,
    previousPage,
    hasNextPage,
    hasPreviousPage,
    reset,
    getDisplayRange,
  };
}

