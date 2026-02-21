/**
 * Storefront Tenant Context
 *
 * Canonical contract for how the storefront zone resolves and propagates
 * tenant (store) identity.  Every server-side data fetch and every
 * client-side component that needs store context must go through this
 * module — direct `headers()` calls or inline Prisma queries that
 * build their own "where slug = ..." clauses are prohibited in new code.
 *
 * ## Trust Boundary
 *
 * | Source          | Trust level | Notes                                |
 * |-----------------|-------------|--------------------------------------|
 * | `params.slug`   | Untrusted   | Comes from URL; validated via DB     |
 * | `x-store-id`    | Conditional | Only trusted when slug matches       |
 * | `x-store-slug`  | Conditional | Set by proxy; verified against param |
 * | `x-store-name`  | Informational | Never used for authz               |
 * | `x-store-access-mode` | Informational | "subdomain" or "path"       |
 *
 * @see docs/architecture/ROUTING_CONTRACTS.md
 * @see docs/architecture/TENANT_RISK_REGISTER.md
 */

import { headers } from "next/headers";
import {
  HEADER_STORE_ID,
  HEADER_STORE_SLUG,
  HEADER_STORE_NAME,
  HEADER_STORE_ACCESS_MODE,
} from "@stormcom/shared/headers";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Store access mode — how the request reached the storefront. */
export type StoreAccessMode = "subdomain" | "path";

/**
 * Minimal store identity resolved from route params + validated headers.
 * Enough to scope all downstream queries without another DB round-trip.
 */
export interface TenantIdentity {
  /** Primary key of the store row. Always verified against the DB. */
  storeId: string;
  /** URL-safe slug used in route segments. */
  slug: string;
  /** Human-readable store name (for display, not authz). */
  name: string;
  /** How the client reached the storefront. */
  accessMode: StoreAccessMode;
}

/**
 * Full tenant context available in server components after resolution.
 * Extends identity with commonly needed store metadata.
 */
export interface TenantContext extends TenantIdentity {
  /** Store logo URL (nullable). */
  logo: string | null;
  /** Store description (nullable). */
  description: string | null;
  /** Store email (nullable). */
  email: string | null;
  /** Store phone (nullable). */
  phone: string | null;
  /** Organization that owns this store. */
  organizationId: string;
}

// ---------------------------------------------------------------------------
// Resolution
// ---------------------------------------------------------------------------

/**
 * Resolve tenant identity from the URL slug parameter.
 *
 * Uses header-based shortcircuiting when the proxy has already resolved
 * the store and injected trusted headers (the slug must still match).
 *
 * @param slug  The `[slug]` route parameter (UNTRUSTED — comes from URL).
 * @returns     Verified TenantIdentity or `null` if store not found.
 */
export async function resolveTenantIdentity(
  slug: string
): Promise<TenantIdentity | null> {
  const headerStore = await headers();
  const headerSlug = headerStore.get(HEADER_STORE_SLUG);
  const headerId = headerStore.get(HEADER_STORE_ID);
  const headerName = headerStore.get(HEADER_STORE_NAME);
  const accessModeRaw = headerStore.get(HEADER_STORE_ACCESS_MODE);

  // Fast path: proxy already resolved and header trust boundary passes.
  if (headerId && headerSlug === slug && headerName) {
    return {
      storeId: headerId,
      slug,
      name: headerName,
      accessMode: accessModeRaw === "subdomain" ? "subdomain" : "path",
    };
  }

  // Slow path: verify slug against DB.
  const store = await prisma.store.findFirst({
    where: { slug, deletedAt: null },
    select: { id: true, name: true, slug: true },
  });

  if (!store) return null;

  return {
    storeId: store.id,
    slug: store.slug,
    name: store.name,
    accessMode: accessModeRaw === "subdomain" ? "subdomain" : "path",
  };
}

/**
 * Resolve full tenant context (identity + metadata).
 *
 * Use this when the page needs store metadata (logo, description, etc.)
 * in addition to identity.
 *
 * @param slug  The `[slug]` route parameter (UNTRUSTED).
 * @param select  Optional Prisma select to narrow the query.
 * @returns     Full TenantContext or `null` if store not found.
 */
export async function resolveTenantContext(
  slug: string,
  select?: Prisma.StoreSelect
): Promise<TenantContext | null> {
  const store = await prisma.store.findFirst({
    where: { slug, deletedAt: null },
    select: select ?? {
      id: true,
      name: true,
      slug: true,
      logo: true,
      description: true,
      email: true,
      phone: true,
      organizationId: true,
    },
  });

  if (!store) return null;

  const headerStore = await headers();
  const accessModeRaw = headerStore.get(HEADER_STORE_ACCESS_MODE);

  return {
    storeId: store.id as string,
    slug: store.slug as string,
    name: store.name as string,
    logo: (store.logo as string | null) ?? null,
    description: (store.description as string | null) ?? null,
    email: (store.email as string | null) ?? null,
    phone: (store.phone as string | null) ?? null,
    organizationId: store.organizationId as string,
    accessMode: accessModeRaw === "subdomain" ? "subdomain" : "path",
  };
}

// ---------------------------------------------------------------------------
// Guard helpers
// ---------------------------------------------------------------------------

/**
 * Assert that a TenantIdentity was resolved, or throw/redirect.
 * Use at the top of server components to ensure the slug is valid.
 */
export function requireTenant<T extends TenantIdentity>(
  tenant: T | null,
  slug: string
): asserts tenant is T {
  if (!tenant) {
    throw new Error(
      `Store not found for slug "${slug}". ` +
        "This should trigger the not-found boundary."
    );
  }
}

/**
 * Create a Prisma `where` clause scoped to the current tenant.
 * Ensures every query includes the `storeId` filter.
 */
export function tenantWhere(
  tenant: TenantIdentity,
  extra?: Record<string, unknown>
): Record<string, unknown> {
  return {
    storeId: tenant.storeId,
    deletedAt: null,
    ...extra,
  };
}
