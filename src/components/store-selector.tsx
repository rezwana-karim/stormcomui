"use client";

// src/components/store-selector.tsx
// Component to select/create store for organization

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useApiQuery } from '@/hooks/useApiQuery';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, RefreshCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Cookie name - must match the server-side constant
const SELECTED_STORE_COOKIE = 'selected_store_id';
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

interface Store {
  id: string;
  name: string;
  slug: string;
}

interface StoreSelectorProps {
  onStoreChange?: (storeId: string) => void;
}

/**
 * Set a cookie with the selected store ID
 * Uses path=/ to ensure cookie is available across all pages
 */
function setStoreCookie(storeId: string) {
  // Set cookie to expire in 30 days
  const expires = new Date();
  expires.setDate(expires.getDate() + 30);
  document.cookie = `${SELECTED_STORE_COOKIE}=${storeId}; path=/; expires=${expires.toUTCString()}; SameSite=Lax`;
}

/**
 * Get the stored store ID from cookie
 */
function getStoreCookie(): string | null {
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === SELECTED_STORE_COOKIE) {
      return value;
    }
  }
  return null;
}

export function StoreSelector({ onStoreChange }: StoreSelectorProps) {
  const { data: session, status } = useSession();
  const [selectedStore, setSelectedStore] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const onStoreChangeRef = useRef(onStoreChange);
  
  // Use custom API query hook
  const { data: storesData, loading, error } = useApiQuery<{ data?: Store[]; stores?: Store[] }>({
    url: '/api/stores',
    enabled: status !== 'loading' && !!session?.user,
    onSuccess: (result) => {
      const typedResult = result as { data?: Store[]; stores?: Store[] };
      const storeList: Store[] = typedResult.data || typedResult.stores || [];
      
      // Check for previously selected store in cookie
      const savedStoreId = getStoreCookie();
      const savedStoreValid = savedStoreId && storeList.some(s => s.id === savedStoreId);
      
      // Use saved store if valid, otherwise default to first store
      if (storeList.length > 0 && !selectedStore) {
        const storeIdToSelect = savedStoreValid ? savedStoreId : storeList[0].id;
        setSelectedStore(storeIdToSelect);
        setStoreCookie(storeIdToSelect);
        onStoreChangeRef.current?.(storeIdToSelect);
      }
    },
  });
  
  const stores: Store[] = storesData?.data || storesData?.stores || [];
  
  // Update ref when callback changes
  useEffect(() => {
    onStoreChangeRef.current = onStoreChange;
  }, [onStoreChange]);

  // Handle store selection change
  const handleStoreChange = useCallback((storeId: string) => {
    setSelectedStore(storeId);
    setStoreCookie(storeId); // Persist to cookie
    onStoreChangeRef.current?.(storeId);
  }, []);

  // Retry function for failed fetches
  const handleRetry = useCallback(() => {
    setError(null);
    setLoading(true);
    setRetryCount(prev => prev + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;
    let retryTimeout: NodeJS.Timeout;

    async function fetchStores(attempt = 0) {
      if (status === 'loading') return;
      
      if (!session?.user) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const response = await fetch('/api/stores', {
          headers: {
            'Cache-Control': 'no-cache',
          },
        });
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `Failed to fetch stores (${response.status})`);
        }
        const result = await response.json();
        const storeList: Store[] = result.data || result.stores || [];
        
        if (isMounted) {
          setStores(storeList);
          setError(null);
          
          // Check for previously selected store in cookie
          const savedStoreId = getStoreCookie();
          const savedStoreValid = savedStoreId && storeList.some(s => s.id === savedStoreId);
          
          // Use saved store if valid, otherwise default to first store
          if (storeList.length > 0 && !selectedStore) {
            const storeIdToSelect = savedStoreValid ? savedStoreId : storeList[0].id;
            setSelectedStore(storeIdToSelect);
            setStoreCookie(storeIdToSelect); // Ensure cookie is set
            onStoreChangeRef.current?.(storeIdToSelect);
          }
        }
      } catch (err) {
        // Retry logic for network errors
        if (attempt < MAX_RETRIES && isMounted) {
          console.warn(`Store fetch attempt ${attempt + 1} failed, retrying...`);
          retryTimeout = setTimeout(() => {
            if (isMounted) fetchStores(attempt + 1);
          }, RETRY_DELAY * (attempt + 1));
          return;
        }
        
        if (isMounted) {
          console.error('Failed to fetch stores after retries:', err);
          setError(err instanceof Error ? err.message : 'Failed to fetch stores');
          setStores([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchStores();
    
    return () => {
      isMounted = false;
      if (retryTimeout) clearTimeout(retryTimeout);
    };
  }, [session, status, selectedStore, retryCount]);

  if (status === 'loading' || loading) {
    return (
      <div className="flex h-10 w-[200px] items-center justify-center rounded-md border bg-muted">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 text-sm text-destructive">
        <span>Error loading stores</span>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={handleRetry}
          className="h-6 px-2"
        >
          <RefreshCcw className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  if (stores.length === 0) {
    return (
      <div className="text-sm text-muted-foreground">
        No stores available. Create a store to get started.
      </div>
    );
  }

  return (
    <Select value={selectedStore} onValueChange={handleStoreChange}>
      <SelectTrigger className="w-[200px]">
        <SelectValue placeholder="Select store" />
      </SelectTrigger>
      <SelectContent>
        {stores.map((store) => (
          <SelectItem key={store.id} value={store.id}>
            {store.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
