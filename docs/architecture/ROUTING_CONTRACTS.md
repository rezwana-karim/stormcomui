# Routing Contracts

> Last updated: 2026-02-22
> Status: Phase 0 — Pre-split (defining contracts)

## Tenant Identity Headers

These headers are set by the dashboard zone's proxy on every request that arrives via subdomain or custom domain routing. They flow downstream to the storefront zone through rewrites.

| Header | Type | Set By | Example | Purpose |
|--------|------|--------|---------|---------|
| `x-store-id` | `string (CUID)` | Dashboard Proxy | `cm7abc123def` | Primary store identifier |
| `x-store-slug` | `string` | Dashboard Proxy | `demo-store` | Human-readable store slug |
| `x-store-name` | `string` | Dashboard Proxy | `Demo Store` | Display name |
| `x-store-access-mode` | `'subdomain' \| undefined` | Dashboard Proxy | `subdomain` | How the store was accessed |

### Header Trust Boundary

**CRITICAL SECURITY RULE:**

> Never trust `x-store-id` alone. Always validate that `x-store-slug` matches the route param before using the header ID.

Rationale: A client could forge `x-store-id` on a direct `/store/[slug]` request. The proxy sets both headers together, so matching slug confirms the header came from the proxy, not a forged client request.

Implementation reference: `src/lib/storefront/server/resolve-storefront-store.ts`

```typescript
// CORRECT: Validate header trust boundary
const useHeaderId = headerStoreId && headerSlug === slug;
const store = await prisma.store.findFirst({
  where: useHeaderId
    ? { id: headerStoreId, deletedAt: null }     // Trusted fast path
    : { slug, deletedAt: null },                  // Fallback: lookup by slug
});
```

### Access Mode Implications

| `x-store-access-mode` | URL Prefix | Link Behavior |
|----------------------|------------|---------------|
| `'subdomain'` | `""` (empty) | Links render as `/products`, `/cart` |
| `undefined` (direct path) | `/store/{slug}` | Links render as `/store/{slug}/products` |

Implementation reference: `src/lib/store-url.ts` → `getStoreUrlPrefix(slug)`

## Cross-Zone Header Propagation

When the dashboard proxy rewrites a request to the storefront zone:

1. Proxy sets `x-store-*` headers on the rewrite response
2. Next.js rewrites forward these headers to the destination zone
3. Storefront zone reads headers via `headers()` API

**Important:** Response headers set in proxy ARE propagated when using `NextResponse.rewrite()` with `request: { headers }`. However, the storefront zone should always validate against the route `[slug]` param as a fallback.

## URL Conventions

### Storefront Routes (Storefront Zone)

```
/store/[slug]                    → Store homepage
/store/[slug]/products           → Product listing
/store/[slug]/products/[id]      → Product detail
/store/[slug]/categories         → Category listing
/store/[slug]/categories/[id]    → Category detail
/store/[slug]/cart               → Shopping cart
/store/[slug]/checkout           → Checkout flow
/store/[slug]/orders             → Order history
/store/[slug]/orders/[id]        → Order detail
/store-not-found                 → Invalid store page
```

### Dashboard Routes (Dashboard Zone)

```
/dashboard                       → Main dashboard
/dashboard/stores                → Store management
/dashboard/stores/[storeId]/*    → Store-specific admin
/dashboard/products              → Product management
/dashboard/orders                → Order management
/dashboard/customers             → Customer management
/dashboard/settings              → Account settings
/dashboard/analytics             → Analytics
/dashboard/subscriptions         → Billing/subscriptions
```

### API Routes (Dashboard Zone)

```
/api/auth/[...nextauth]          → NextAuth handler
/api/stores/lookup               → Store resolution (used by proxy)
/api/stores/[id]/*               → Store CRUD
/api/products/*                  → Product CRUD
/api/orders/*                    → Order management
/api/webhooks/*                  → External webhooks (SSLCommerz, etc.)
```

## Multi-Zone Rewrite Rules (Dashboard → Storefront)

```typescript
// apps/dashboard/next.config.ts
async rewrites() {
  const storefrontUrl = process.env.STOREFRONT_URL || 'http://localhost:3001';
  return {
    beforeFiles: [
      // Forward storefront routes to storefront zone
      {
        source: '/store/:path*',
        destination: `${storefrontUrl}/store/:path*`,
      },
      {
        source: '/store-not-found',
        destination: `${storefrontUrl}/store-not-found`,
      },
      // Forward storefront assets (assetPrefix = /sf)
      {
        source: '/sf/_next/:path*',
        destination: `${storefrontUrl}/sf/_next/:path*`,
      },
    ],
  };
}
```

## Cross-Zone Navigation Rules

| From | To | Mechanism | Reason |
|------|----|-----------|--------|
| Storefront → Dashboard | `<a href="/dashboard">` | Hard navigation | Different zones |
| Dashboard → Storefront | `<a href="/store/{slug}">` | Hard navigation | Different zones |
| Within Storefront | `<Link href="/store/{slug}/products">` | Soft navigation | Same zone |
| Within Dashboard | `<Link href="/dashboard/products">` | Soft navigation | Same zone |

**Helper component:** `CrossZoneLink` ensures correct `<a>` usage for cross-zone links.
