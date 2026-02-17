/**
 * Pure utility functions for storefront URL generation.
 * Safe to import from both Server and Client Components.
 */

/**
 * Builds a storefront page URL given a prefix and path.
 * Handles edge cases like trailing slashes and root paths.
 */
export function buildStoreUrl(prefix: string, path: string): string {
  if (!path || path === "/") {
    return prefix || "/";
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${prefix}${normalizedPath}`;
}

/**
 * Builds an API URL for store endpoints.
 * API routes always use the full /api/store/{slug}/... path because
 * the middleware skips API routes during subdomain rewriting.
 */
export function buildStoreApiUrl(slug: string, path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `/api/store/${slug}${normalizedPath}`;
}
