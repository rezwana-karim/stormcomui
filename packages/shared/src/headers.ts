/**
 * @stormcom/shared - Cross-zone header contracts
 *
 * Defines the HTTP header names used for tenant identity propagation
 * between the dashboard proxy and the storefront zone.
 *
 * @see docs/architecture/ROUTING_CONTRACTS.md
 */

// ─── Header Names ────────────────────────────────────────────────────────────

/** CUID store identifier set by proxy after subdomain/custom-domain lookup */
export const HEADER_STORE_ID = "x-store-id" as const;

/** URL-safe slug set by proxy (used for trust boundary validation) */
export const HEADER_STORE_SLUG = "x-store-slug" as const;

/** Human-readable store display name */
export const HEADER_STORE_NAME = "x-store-name" as const;

/**
 * Access mode set by proxy:
 * - `"subdomain"` — request arrived via vendor.codestormhub.live
 * - absent — request arrived via direct /store/[slug] path
 */
export const HEADER_STORE_ACCESS_MODE = "x-store-access-mode" as const;

// ─── Access Modes ────────────────────────────────────────────────────────────

export const ACCESS_MODE_SUBDOMAIN = "subdomain" as const;

export type StoreAccessMode = typeof ACCESS_MODE_SUBDOMAIN | undefined;

// ─── Header Types ────────────────────────────────────────────────────────────

/**
 * Shape of proxy-set tenant identity headers.
 * All values are `string | null` because headers may be absent.
 */
export interface ProxyTenantHeaders {
  /** Store CUID (present when proxy resolved the store) */
  storeId: string | null;
  /** Store slug (present when proxy resolved the store) */
  storeSlug: string | null;
  /** Store display name */
  storeName: string | null;
  /** Access mode: "subdomain" or undefined */
  accessMode: StoreAccessMode;
}

// ─── Header Utilities ────────────────────────────────────────────────────────

/**
 * Create a headers object for proxy→storefront propagation.
 * Used in proxy.ts when setting rewrite headers.
 */
export function createTenantHeaders(store: {
  id: string;
  slug: string;
  name: string;
}): Record<string, string> {
  return {
    [HEADER_STORE_ID]: store.id,
    [HEADER_STORE_SLUG]: store.slug,
    [HEADER_STORE_NAME]: store.name,
    [HEADER_STORE_ACCESS_MODE]: ACCESS_MODE_SUBDOMAIN,
  };
}

/**
 * Validate trust boundary: header slug must match route slug
 * before trusting header store ID.
 *
 * @param headerSlug - Slug from x-store-slug header
 * @param routeSlug  - Slug from [slug] route param
 * @returns Whether the header is trustworthy
 */
export function isTrustedHeader(
  headerSlug: string | null,
  routeSlug: string
): boolean {
  return headerSlug === routeSlug;
}
