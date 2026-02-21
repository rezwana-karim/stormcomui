# Zone Ownership Map

> Last updated: 2026-02-22
> Status: Phase 0 — Pre-split (single app)

## Overview

StormCom is being incrementally split into two Next.js 16 "zones" (separate Vercel projects) to:

1. **Reduce build times** — storefront and dashboard change at different cadences
2. **Improve tenant isolation** — storefront is mostly public; dashboard requires auth
3. **Enable independent scaling** — storefront traffic patterns differ from dashboard
4. **Allow independent deployment** — storefront can ship without dashboard changes

## Zone Definitions

### Dashboard Zone (`apps/dashboard`) — Primary

The "routing primary" — this zone handles all authenticated routes, API endpoints, and the NextAuth session.

| Surface | Paths | Owner |
|---------|-------|-------|
| Auth | `/login`, `/signup`, `/verify-email` | Dashboard |
| Dashboard | `/dashboard/**` | Dashboard |
| Settings | `/settings/**` | Dashboard |
| Team | `/team/**` | Dashboard |
| Projects | `/projects/**` | Dashboard |
| Products | `/products/**` | Dashboard |
| Admin | `/admin/**` | Dashboard |
| Onboarding | `/onboarding/**` | Dashboard |
| Payment | `/payment/**` | Dashboard |
| Checkout | `/checkout/**` | Dashboard |
| API routes | `/api/**` | Dashboard |
| NextAuth | `/api/auth/[...nextauth]` | Dashboard |
| Landing page | `/` | Dashboard |
| Proxy | Subdomain→store rewriting, auth gating | Dashboard |

**Responsibilities:**
- Owns the PostgreSQL database and Prisma schema
- Runs all database migrations (`prisma migrate deploy`)
- Owns NextAuth session (JWT strategy)
- Serves as the "routing primary" — rewrites `/store/*` to storefront zone
- Hosts all merchant-facing admin UI
- Hosts all API routes

### Storefront Zone (`apps/storefront`) — Secondary

Tenant-facing public storefront. Served under `/store/[slug]/*` paths or via subdomain/custom domain.

| Surface | Paths | Owner |
|---------|-------|-------|
| Store home | `/store/[slug]` | Storefront |
| Products | `/store/[slug]/products/**` | Storefront |
| Categories | `/store/[slug]/categories/**` | Storefront |
| Cart | `/store/[slug]/cart` | Storefront |
| Checkout | `/store/[slug]/checkout/**` | Storefront |
| Orders | `/store/[slug]/orders/**` | Storefront |
| Store not found | `/store-not-found` | Storefront |

**Responsibilities:**
- Renders tenant storefront pages (SSR/SSG)
- Applies tenant theme (CSS variables from config)
- Reads store identity from headers set by dashboard proxy
- Consumes dashboard API for data (or limited read-only DB access)
- Does NOT run migrations
- Does NOT own NextAuth session

## Shared Packages (`packages/*`)

| Package | Contents | Consumers |
|---------|----------|-----------|
| `@stormcom/shared` | Types, constants, header contracts, TenantContext | Both zones |
| `@stormcom/ui` | shadcn-ui primitives (Button, Card, Dialog, etc.) | Both zones |
| `@stormcom/storefront-engine` | Storefront config engine (types, schema, theme CSS, section registry) | Storefront zone, Dashboard editor |
| `@stormcom/db` (optional) | Prisma client + strict DAL (if storefront needs DB) | Dashboard (primary), Storefront (read-only) |

## Request Flow

### Subdomain Access (e.g., `demo.codestormhub.live/products`)

```
Client → CDN → Dashboard Zone Proxy
  1. Extract subdomain: "demo"
  2. Lookup store by subdomain → API call
  3. Rewrite: /products → /store/demo/products
  4. Set headers: x-store-id, x-store-slug, x-store-name, x-store-access-mode=subdomain
  5. next.config.ts rewrite: /store/* → Storefront Zone
  6. Storefront Zone renders page using header data
```

### Direct Path Access (e.g., `codestormhub.live/store/demo/products`)

```
Client → CDN → Dashboard Zone
  1. No subdomain detected
  2. next.config.ts rewrite: /store/* → Storefront Zone
  3. Storefront Zone resolves store from route param [slug]
```

### Dashboard Access (e.g., `codestormhub.live/dashboard`)

```
Client → CDN → Dashboard Zone Proxy
  1. Auth check: getToken() from JWT
  2. If unauthenticated → redirect to /login
  3. If authenticated → proceed to dashboard route
```

## Asset Isolation

| Zone | assetPrefix | Asset URL pattern |
|------|------------|-------------------|
| Dashboard | _(none — default)_ | `/_next/static/...` |
| Storefront | `/sf` | `/sf/_next/static/...` |

Dashboard zone rewrites `/sf/_next/*` to storefront zone, preventing asset collisions.

## Environment Variable Ownership

| Variable | Dashboard | Storefront | Notes |
|----------|-----------|------------|-------|
| `DATABASE_URL` | ✅ Required | ⚠️ Read-only (if needed) | Dashboard owns migrations |
| `NEXTAUTH_SECRET` | ✅ Required | ❌ Not needed | Auth lives in dashboard |
| `NEXTAUTH_URL` | ✅ Required | ❌ Not needed | |
| `RESEND_API_KEY` | ✅ Required | ❌ Not needed | Email from dashboard |
| `SSLCOMMERZ_*` | ✅ Required | ❌ Not needed | Payment in dashboard |
| `FACEBOOK_*` | ✅ Required | ❌ Not needed | Integrations in dashboard |
| `NEXT_PUBLIC_APP_DOMAIN` | ✅ Required | ✅ Required | Shared domain for cookies/CORS |
| `STOREFRONT_URL` | ✅ Required | ❌ N/A | Dashboard needs to know storefront origin for rewrites |
| `NEXT_PUBLIC_DASHBOARD_URL` | ❌ N/A | ✅ Required | For cross-zone links back to dashboard |
