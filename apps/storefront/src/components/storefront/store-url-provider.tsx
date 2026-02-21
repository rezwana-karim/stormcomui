"use client";

import { createContext, useContext, useCallback, type ReactNode } from "react";
import { buildStoreUrl, buildStoreApiUrl } from "@/lib/store-url-shared";
import type { CurrencyConfig, FooterConfig } from "@/lib/storefront/types";
import { formatPrice, getCurrencyConfig } from "@/lib/storefront/currency";

interface StoreUrlContextValue {
  /** URL prefix: "" for subdomain access, "/store/{slug}" for direct access */
  prefix: string;
  /** Store slug (always available) */
  slug: string;
  /** Build a storefront page URL (e.g., storeUrl("/products") → "/products" or "/store/demo-store/products") */
  storeUrl: (path: string) => string;
  /** Build a store API URL (always includes /api/store/{slug} prefix) */
  storeApiUrl: (path: string) => string;
  /** Store currency configuration */
  currency: CurrencyConfig;
  /** Format a price using the store's currency settings */
  fmtPrice: (amount: number) => string;
  /** Footer configuration */
  footer: FooterConfig | null;
}

const StoreUrlContext = createContext<StoreUrlContextValue | null>(null);

interface StoreUrlProviderProps {
  children: ReactNode;
  /** URL prefix determined by server (empty for subdomain, "/store/{slug}" for direct) */
  prefix: string;
  /** Store slug */
  slug: string;
  /** Store currency config (from StorefrontConfig.currency or store.currency code) */
  currency?: CurrencyConfig;
  /** Store's raw currency code as fallback (e.g., 'BDT', 'USD') */
  currencyCode?: string;
  /** Footer configuration from StorefrontConfig */
  footer?: FooterConfig | null;
}

/**
 * Provides domain-aware URL generation, currency formatting, and footer config for storefront components.
 *
 * Subdomain access (demo-store.codestormhub.live): links are relative ("/products")
 * Direct access (codestormhub.live/store/demo-store): links include slug ("/store/demo-store/products")
 */
export function StoreUrlProvider({ children, prefix, slug, currency, currencyCode, footer }: StoreUrlProviderProps) {
  const resolvedCurrency = currency ?? getCurrencyConfig(currencyCode ?? 'BDT');

  const storeUrl = useCallback(
    (path: string) => buildStoreUrl(prefix, path),
    [prefix],
  );

  const storeApiUrl = useCallback(
    (path: string) => buildStoreApiUrl(slug, path),
    [slug],
  );

  const fmtPrice = useCallback(
    (amount: number) => formatPrice(amount, resolvedCurrency),
    [resolvedCurrency],
  );

  return (
    <StoreUrlContext.Provider value={{ prefix, slug, storeUrl, storeApiUrl, currency: resolvedCurrency, fmtPrice, footer: footer ?? null }}>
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

/**
 * Hook to access the store's currency formatter.
 * Convenience alias for useStoreUrl().fmtPrice
 */
export function useStoreCurrency() {
  const { currency, fmtPrice } = useStoreUrl();
  return { currency, fmtPrice };
}
