import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  HEADER_STORE_ID,
  HEADER_STORE_SLUG,
  HEADER_STORE_NAME,
  HEADER_STORE_ACCESS_MODE,
} from "@stormcom/shared/headers";

/**
 * Resolve a storefront store from the route slug and optional proxy headers.
 *
 * Security: only trusts `x-store-id` when `x-store-slug` matches the route
 * param — prevents cross-tenant confusion if a client forges headers on a
 * direct `/store/[slug]` request.
 *
 * @param slug  – The `[slug]` route param
 * @param select – Prisma `select` clause (or `include`) for the store query
 * @returns The resolved store row (typed by the select clause)
 */
export async function resolveStorefrontStore<
  S extends Prisma.StoreSelect,
>(
  slug: string,
  select: S,
): Promise<Prisma.StoreGetPayload<{ select: S }>> {
  const headersList = await headers();
  const headerStoreId = headersList.get(HEADER_STORE_ID);
  const headerSlug = headersList.get(HEADER_STORE_SLUG);

  // Trust header ID only when the proxy-set slug matches the route param
  const useHeaderId = headerStoreId && headerSlug === slug;

  const store = await prisma.store.findFirst({
    where: useHeaderId
      ? { id: headerStoreId, deletedAt: null }
      : { slug, deletedAt: null },
    select,
  });

  if (!store) {
    notFound();
  }

  // Cast is safe — Prisma narrows the shape via the generic select param
  return store as Prisma.StoreGetPayload<{ select: S }>;
}

/**
 * Read storefront-related headers set by the proxy (proxy.ts).
 *
 * Validates `x-store-slug` matches the route slug before returning trusted
 * header values. If the slug doesn't match (or headers are absent), returns
 * null values — callers should fall back to database lookups.
 */
export async function getStorefrontHeaders(slug: string) {
  const headersList = await headers();
  const headerSlug = headersList.get(HEADER_STORE_SLUG);
  const slugMatches = headerSlug === slug;

  return {
    storeId: slugMatches ? headersList.get(HEADER_STORE_ID) : null,
    storeName: slugMatches ? headersList.get(HEADER_STORE_NAME) : null,
    accessMode: headersList.get(HEADER_STORE_ACCESS_MODE),
  };
}
