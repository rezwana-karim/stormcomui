"use client";

/**
 * Store Context Provider
 * 
 * Provides selected store state across the application.
 * Reads initial store from cookie and syncs selections.
 * Used by website builder and other store-dependent features.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useSession } from 'next-auth/react';

// Cookie name - must match server-side constant
const SELECTED_STORE_COOKIE = 'selected_store_id';

// Store interface
export interface Store {
  id: string;
  name: string;
  slug: string;
  storefrontConfig?: string | null;
}

// Context state interface
interface StoreContextState {
  store: Store | null;
  stores: Store[];
  isLoading: boolean;
  error: string | null;
  selectStore: (storeId: string) => void;
  refreshStores: () => Promise<void>;
}

// Create context with default values
const StoreContext = createContext<StoreContextState>({
  store: null,
  stores: [],
  isLoading: true,
  error: null,
  selectStore: () => {},
  refreshStores: async () => {},
});

/**
 * Set a cookie with the selected store ID
 * Uses path=/ to ensure cookie is available across all pages
 */
function setStoreCookie(storeId: string) {
  const expires = new Date();
  expires.setDate(expires.getDate() + 30);
  document.cookie = `${SELECTED_STORE_COOKIE}=${storeId}; path=/; expires=${expires.toUTCString()}; SameSite=Lax`;
}

/**
 * Get the stored store ID from cookie
 */
function getStoreCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === SELECTED_STORE_COOKIE) {
      return value;
    }
  }
  return null;
}

interface StoreProviderProps {
  children: ReactNode;
  initialStoreId?: string | null;
}

/**
 * Store Provider Component
 * 
 * Wraps the application to provide store context.
 * Fetches stores on mount and selects the appropriate store.
 */
export function StoreProvider({ children, initialStoreId }: StoreProviderProps) {
  const { data: session, status } = useSession();
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(initialStoreId || null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch stores from API
  const fetchStores = useCallback(async () => {
    if (status === 'loading' || !session?.user) {
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const response = await fetch('/api/stores');
      if (!response.ok) {
        throw new Error('Failed to fetch stores');
      }
      
      const result = await response.json();
      const storeList: Store[] = result.data || result.stores || [];
      setStores(storeList);

      // Check for previously selected store in cookie
      const savedStoreId = getStoreCookie();
      const savedStoreValid = savedStoreId && storeList.some(s => s.id === savedStoreId);

      // Use saved store if valid, otherwise default to first store
      if (storeList.length > 0 && !selectedStoreId) {
        const storeIdToSelect = savedStoreValid ? savedStoreId : storeList[0].id;
        setSelectedStoreId(storeIdToSelect);
        setStoreCookie(storeIdToSelect);
      }
    } catch (err) {
      console.error('Error fetching stores:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch stores');
    } finally {
      setIsLoading(false);
    }
  }, [session?.user, status, selectedStoreId]);

  // Fetch stores on mount
  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  // Handle store selection
  const selectStore = useCallback((storeId: string) => {
    const storeExists = stores.some(s => s.id === storeId);
    if (storeExists) {
      setSelectedStoreId(storeId);
      setStoreCookie(storeId);
    }
  }, [stores]);

  // Refresh stores
  const refreshStores = useCallback(async () => {
    await fetchStores();
  }, [fetchStores]);

  // Get current store object
  const currentStore = stores.find(s => s.id === selectedStoreId) || null;

  const contextValue: StoreContextState = {
    store: currentStore,
    stores,
    isLoading: isLoading || status === 'loading',
    error,
    selectStore,
    refreshStores,
  };

  return (
    <StoreContext.Provider value={contextValue}>
      {children}
    </StoreContext.Provider>
  );
}

/**
 * Hook to access store context
 */
export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}

/**
 * Hook to get current store only (throws if no store)
 */
export function useRequiredStore() {
  const { store, isLoading, error } = useStore();
  
  if (isLoading) {
    return { store: null, isLoading: true, error: null };
  }
  
  if (error) {
    return { store: null, isLoading: false, error };
  }
  
  return { store, isLoading: false, error: null };
}

export { StoreContext };
