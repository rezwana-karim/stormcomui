/**
 * Cart Synchronization Hook
 * 
 * Ensures cart session ID exists and syncs localStorage cart with database
 * for abandoned cart tracking.
 * 
 * Usage:
 * ```tsx
 * function CheckoutPage() {
 *   useCartSync('store-slug');
 *   // ... rest of component
 * }
 * ```
 */

import { useEffect, useRef } from 'react';
import { useCart } from '@/lib/stores/cart-store';
import { getOrCreateCartSessionId } from '@/lib/utils/cart-session';

/**
 * Hook to sync cart with database
 * 
 * @param storeSlug - Current store slug
 * @param options - Sync options
 */
export function useCartSync(
  storeSlug: string,
  options: {
    /** Sync on mount */
    syncOnMount?: boolean;
    /** Sync interval in milliseconds (0 = no interval) */
    syncInterval?: number;
    /** Debounce delay in milliseconds */
    debounceDelay?: number;
  } = {}
) {
  const {
    syncOnMount = true,
    syncInterval = 0,
    debounceDelay = 1000,
  } = options;

  const items = useCart((state) => state.items);
  const syncTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const intervalRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const lastSyncRef = useRef<string>('');

  // Sync function
  const syncCart = async () => {
    // Ensure session ID exists
    const sessionId = getOrCreateCartSessionId();
    
    if (!sessionId || !storeSlug) {
      return;
    }

    // Create snapshot of current cart state for comparison
    const cartSnapshot = JSON.stringify({
      items: items.map(item => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    });

    // Skip if cart hasn't changed since last sync
    if (cartSnapshot === lastSyncRef.current) {
      return;
    }

    try {
      const response = await fetch('/api/cart/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          sessionId,
          storeSlug,
          items,
        }),
      });

      if (!response.ok) {
        throw new Error(`Sync failed: ${response.statusText}`);
      }

      lastSyncRef.current = cartSnapshot;
      
      if (process.env.NODE_ENV === 'development') {
        console.log('[CartSync] Synced cart with database', {
          itemCount: items.length,
          sessionId: sessionId.substring(0, 8) + '...',
        });
      }
    } catch (error) {
      console.warn('[CartSync] Failed to sync cart:', error);
      // Don't throw - cart sync failure should not block the UI
    }
  };

  // Debounced sync on cart changes
  useEffect(() => {
    if (!storeSlug || items.length === 0) {
      return;
    }

    // Clear existing timeout
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }

    // Set new timeout
    syncTimeoutRef.current = setTimeout(() => {
      syncCart();
    }, debounceDelay);

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [items, storeSlug, debounceDelay]);

  // Sync on mount if requested
  useEffect(() => {
    if (syncOnMount && items.length > 0) {
      syncCart();
    }
  }, [syncOnMount]); // Only run on mount

  // Interval sync if configured
  useEffect(() => {
    if (syncInterval > 0 && items.length > 0) {
      intervalRef.current = setInterval(() => {
        syncCart();
      }, syncInterval);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [syncInterval, items.length]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    /** Manually trigger cart sync */
    syncNow: syncCart,
  };
}
