"use client";

import { createContext, useContext, useCallback, type ReactNode } from "react";
import { buildStoreUrl, buildStoreApiUrl } from "@/lib/store-url-shared";

interface StoreUrlContextValue {
  /** URL prefix: "" for subdomain access, "/store/{slug}" for direct access */
  prefix: string;
  /** Store slug (always available) */
  slug: string;
  /** Build a storefront page URL (e.g., storeUrl("/products") → "/products" or "/store/demo-store/products") */
  storeUrl: (path: string) => string;
  /** Build a store API URL (always includes /api/store/{slug} prefix) */
  storeApiUrl: (path: string) => string;
}

const StoreUrlContext = createContext<StoreUrlContextValue | null>(null);

interface StoreUrlProviderProps {
  children: ReactNode;
  /** URL prefix determined by server (empty for subdomain, "/store/{slug}" for direct) */
  prefix: string;
  /** Store slug */
  slug: string;
}

/**
 * Provides domain-aware URL generation for storefront components.
 *
 * Subdomain access (demo-store.codestormhub.live): links are relative ("/products")
 * Direct access (codestormhub.live/store/demo-store): links include slug ("/store/demo-store/products")
 */
export function StoreUrlProvider({ children, prefix, slug }: StoreUrlProviderProps) {
  const storeUrl = useCallback(
    (path: string) => buildStoreUrl(prefix, path),
    [prefix],
  );

  const storeApiUrl = useCallback(
    (path: string) => buildStoreApiUrl(slug, path),
    [slug],
  );

  return (
    <StoreUrlContext.Provider value={{ prefix, slug, storeUrl, storeApiUrl }}>
      {children}
    </StoreUrlContext.Provider>
  );
}

/**
 * Hook to access domain-aware store URL generation.
 * Must be used within a StoreUrlProvider (storefront layout).
 */
export function useStoreUrl(): StoreUrlContextValue {
  const ctx = useContext(StoreUrlContext);
  if (!ctx) {
    throw new Error("useStoreUrl must be used within a StoreUrlProvider");
  }
  return ctx;
}
