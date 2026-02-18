import { headers } from "next/headers";
import { buildStoreUrl, buildStoreApiUrl } from "./store-url-shared";

// Re-export pure functions so existing server-side imports still work
export { buildStoreUrl, buildStoreApiUrl };

/**
 * Determines the URL prefix for storefront page links.
 *
 * When accessed via subdomain (e.g., demo-store.codestormhub.live),
 * the prefix is empty so links render as "/products", "/cart", etc.
 *
 * When accessed via direct path (e.g., codestormhub.live/store/demo-store),
 * the prefix is "/store/{slug}" so links render as "/store/demo-store/products".
 *
 * Server Components only – reads request headers set by middleware.
 */
export async function getStoreUrlPrefix(slug: string): Promise<string> {
  const headersList = await headers();
  const accessMode = headersList.get("x-store-access-mode");
  const storeSlugFromHeaders = headersList.get("x-store-slug");
  const isSubdomainAccess = accessMode === "subdomain" && storeSlugFromHeaders === slug;
  return isSubdomainAccess ? "" : `/store/${slug}`;
}
