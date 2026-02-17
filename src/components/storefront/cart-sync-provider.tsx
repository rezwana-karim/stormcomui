"use client";

import { useCartSync } from "@/hooks/use-cart-sync";

interface CartSyncProviderProps {
  storeSlug: string;
  children: React.ReactNode;
}

/**
 * Client component that wraps storefront pages to ensure
 * cart data is synced to the database for abandoned cart tracking.
 * 
 * Must be mounted inside the store layout so cart changes on ANY
 * storefront page (products, cart, etc.) trigger a database sync,
 * not just the checkout page.
 */
export function CartSyncProvider({ storeSlug, children }: CartSyncProviderProps) {
  useCartSync(storeSlug, {
    syncOnMount: true,
    debounceDelay: 2000, // 2s debounce for browsing pages (less aggressive than checkout)
    syncInterval: 60000, // Periodic sync every 60s to keep session alive
  });

  return <>{children}</>;
}
