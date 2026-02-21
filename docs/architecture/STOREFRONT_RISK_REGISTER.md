# Storefront Tenant Risk Register# Storefront Tenant Risk Register



































































































4. **Audit on schema changes**: Re-run this audit whenever new Prisma models or storefront routes are added.3. **Consider RLS**: When query patterns stabilize, evaluate Postgres Row-Level Security as a defense-in-depth layer.2. **Add rate limiting**: Implement rate limiting on order view/tracking APIs (SR-004).1. **Adopt DAL for all new queries**: Use `src/lib/dal.ts` functions instead of inline Prisma queries.## Recommendations| CRITICAL | 0 | N/A || HIGH | 0 | N/A || MEDIUM | 2 | SR-004 needs rate limiting || LOW | 4 | Monitor ||----------|-------|-----------------|| Severity | Count | Action Required |## Summary**Status**: ✅ MITIGATED — CSS-only, no data accessor bypass access controls.listens for CSS theme updates via postMessage. It does not expose any data**Mitigation**: Preview mode only mounts the `PreviewBridge` component which**Risk**: Anyone can add `?preview=true` to enable preview mode.**Location**: `src/components/storefront/preview-bridge-loader.tsx`**Pattern**: `searchParams.get('preview') === 'true'`### SR-006: Preview Mode**Status**: ✅ MITIGATED by Prisma**Mitigation**: Prisma ORM parameterizes all queries automatically.**Risk**: SQL injection through search parameters.**Location**: Product listing pages**Pattern**: `searchParams.get('q')`, category/brand/sort filters### SR-005: Search Parameter Injection**Action Required**: Add rate limiting to order view endpoint- Order numbers should have sufficient entropy (not sequential)- Order lookup requires both order number AND matching email**Mitigation**: to view other customers' orders.**Risk**: Attacker could enumerate order numbers and guess email addresses**Location**: `src/components/storefront/order-view-client.tsx`**Pattern**: `searchParams.get('orderNumber')` + `searchParams.get('email')`### SR-004: Order Number Enumeration**Status**: ⚠️ ACCEPTABLE RISK — server validates on checkout`storeId` for server-side validation.all items and prices against the DB before processing. Cart items contain**Mitigation**: Cart is client-only (display); server checkout API validatesto potentially access a different store's cart items.**Risk**: Client can manipulate `storeSlug` in Zustand state or localStorage**Location**: `src/lib/stores/cart-store.ts`, cart/checkout pages**Pattern**: `useCart().setStoreSlug(slug)` + localStorage persistence### SR-003: Client Cart Cross-Store**Status**: ✅ MITIGATED — DAL available for new codeNew DAL (`src/lib/dal.ts`) enforces this automatically via `scoped()` helper.**Mitigation**: All existing queries include `storeId` in where clause.**Risk**: Missing `storeId` filter in a query could leak cross-tenant data.**Location**: 19 queries across all server pages**Pattern**: `prisma.product.findMany({ where: { storeId, ... } })`### SR-002: Direct Prisma Queries**Status**: ✅ MITIGATEDcomes from the URL route parameter, which is then verified against the DB.`headerSlug === slug` before using the header-provided store ID. The slug**Mitigation**: The `resolveStorefrontStore()` function validates thatcould serve data for the wrong store.**Risk**: If a malicious client sends a forged `x-store-id` header, the storefront**Location**: `src/lib/storefront/server/resolve-storefront-store.ts`**Pattern**: `headers().get(HEADER_STORE_ID)`### SR-001: Header Trust Boundary## Detailed Findings| SR-006 | Preview mode bypass | `preview-bridge-loader.tsx` | LOW | LOW | Preview only applies CSS; no data access || SR-005 | Search param injection | Product filters, checkout URLs | LOW | LOW | Prisma parameterized queries prevent SQL injection || SR-004 | Order number enumeration | `order-view-client.tsx` | MEDIUM | MEDIUM | Requires email match; add rate limiting || SR-003 | Client cart cross-store | `cart-store.ts` | MEDIUM | LOW | localStorage keyed by `storeSlug`; server validates on checkout || SR-002 | Direct Prisma without storeId | All server pages | LOW | LOW | All queries filter by `storeId`; DAL enforces this || SR-001 | Header trust boundary | `resolve-storefront-store.ts` | LOW | LOW | Slug match validation before trusting `x-store-id` ||---------|----------|----------------|----------|------------|------------|| Risk ID | Category | Files Affected | Severity | Likelihood | Mitigation |## Risk Matrix(no write operations to the database from the storefront zone).All reads are **public** (no authentication required) and **read-only**The storefront zone has **63 tenant-context reads** across 30+ files.## Overview> Last updated: 2026-02-22> Auto-generated from the Phase 5 tenant-context audit.
> Auto-generated from the Phase 5 tenant-context audit.
> Last updated: 2026-02-22

## Overview

The storefront zone has **63 tenant-context reads** across 30+ files.
All reads are **public** (no authentication required) and **read-only**
(no write operations to the database from the storefront zone).

## Risk Matrix

| Risk ID | Category | Files Affected | Severity | Likelihood | Mitigation |
|---------|----------|----------------|----------|------------|------------|
| SR-001 | Header trust boundary | `resolve-storefront-store.ts` | LOW | LOW | Slug match validation before trusting `x-store-id` |
| SR-002 | Direct Prisma without storeId | All server pages | LOW | LOW | All queries filter by `storeId`; DAL enforces this |
| SR-003 | Client cart cross-store | `cart-store.ts` | MEDIUM | LOW | localStorage keyed by `storeSlug`; server validates on checkout |
| SR-004 | Order number enumeration | `order-view-client.tsx` | MEDIUM | MEDIUM | Requires email match; add rate limiting |
| SR-005 | Search param injection | Product filters, checkout URLs | LOW | LOW | Prisma parameterized queries prevent SQL injection |
| SR-006 | Preview mode bypass | `preview-bridge-loader.tsx` | LOW | LOW | Preview only applies CSS; no data access |

## Detailed Findings

### SR-001: Header Trust Boundary

**Pattern**: `headers().get(HEADER_STORE_ID)`
**Location**: `src/lib/storefront/server/resolve-storefront-store.ts`
**Risk**: If a malicious client sends a forged `x-store-id` header, the storefront
could serve data for the wrong store.
**Mitigation**: The `resolveStorefrontStore()` function validates that
`headerSlug === slug` before using the header-provided store ID. The slug
comes from the URL route parameter, which is then verified against the DB.
**Status**: ✅ MITIGATED

### SR-002: Direct Prisma Queries

**Pattern**: `prisma.product.findMany({ where: { storeId, ... } })`
**Location**: 19 queries across all server pages
**Risk**: Missing `storeId` filter in a query could leak cross-tenant data.
**Mitigation**: All existing queries include `storeId` in where clause.
New DAL (`src/lib/dal.ts`) enforces this automatically via `scoped()` helper.
**Status**: ✅ MITIGATED — DAL available for new code

### SR-003: Client Cart Cross-Store

**Pattern**: `useCart().setStoreSlug(slug)` + localStorage persistence
**Location**: `src/lib/stores/cart-store.ts`, cart/checkout pages
**Risk**: Client can manipulate `storeSlug` in Zustand state or localStorage
to potentially access a different store's cart items.
**Mitigation**: Cart is client-only (display); server checkout API validates
all items and prices against the DB before processing. Cart items contain
`storeId` for server-side validation.
**Status**: ⚠️ ACCEPTABLE RISK — server validates on checkout

### SR-004: Order Number Enumeration

**Pattern**: `searchParams.get('orderNumber')` + `searchParams.get('email')`
**Location**: `src/components/storefront/order-view-client.tsx`
**Risk**: Attacker could enumerate order numbers and guess email addresses
to view other customers' orders.
**Mitigation**: 
- Order lookup requires both order number AND matching email
- Order numbers should have sufficient entropy (not sequential)
**Action Required**: Add rate limiting to order view endpoint

### SR-005: Search Parameter Injection

**Pattern**: `searchParams.get('q')`, category/brand/sort filters
**Location**: Product listing pages
**Risk**: SQL injection through search parameters.
**Mitigation**: Prisma ORM parameterizes all queries automatically.
**Status**: ✅ MITIGATED by Prisma

### SR-006: Preview Mode

**Pattern**: `searchParams.get('preview') === 'true'`
**Location**: `src/components/storefront/preview-bridge-loader.tsx`
**Risk**: Anyone can add `?preview=true` to enable preview mode.
**Mitigation**: Preview mode only mounts the `PreviewBridge` component which
listens for CSS theme updates via postMessage. It does not expose any data
or bypass access controls.
**Status**: ✅ MITIGATED — CSS-only, no data access

## Summary

| Severity | Count | Action Required |
|----------|-------|-----------------|
| LOW | 4 | Monitor |
| MEDIUM | 2 | SR-004 needs rate limiting |
| HIGH | 0 | N/A |
| CRITICAL | 0 | N/A |

## Recommendations

1. **Adopt DAL for all new queries**: Use `src/lib/dal.ts` functions instead of inline Prisma queries.
2. **Add rate limiting**: Implement rate limiting on order view/tracking APIs (SR-004).
3. **Consider RLS**: When query patterns stabilize, evaluate Postgres Row-Level Security as a defense-in-depth layer.
4. **Audit on schema changes**: Re-run this audit whenever new Prisma models or storefront routes are added.
