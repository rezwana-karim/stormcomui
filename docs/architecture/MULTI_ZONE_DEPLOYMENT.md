# Multi-Zone Vercel Deployment Guide

## Prerequisites

- Two Vercel projects: `stormcom-dashboard` and `stormcom-storefront`
- Both projects point at the same Git repository
- Dashboard project root: `.` (repo root)
- Storefront project root: `apps/storefront`

## Environment Variables

### Dashboard Project (`stormcom-dashboard`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Yes | JWT signing secret (32+ chars) |
| `NEXTAUTH_URL` | Yes | Dashboard URL (e.g., `https://dashboard.stormcom.app`) |
| `RESEND_API_KEY` | Yes | Email delivery API key |
| `EMAIL_FROM` | Yes | Sender email address |
| `NEXT_PUBLIC_APP_URL` | Yes | Public dashboard URL |
| `STOREFRONT_URL` | Yes | Internal storefront URL for multi-zone rewrites |
| `SSLCOMMERZ_STORE_ID` | Conditional | SSLCommerz payment gateway |
| `SSLCOMMERZ_STORE_PASSWORD` | Conditional | SSLCommerz payment gateway |

### Storefront Project (`stormcom-storefront`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Same PostgreSQL connection string (read-only preferred) |
| `NEXT_PUBLIC_APP_URL` | Yes | Public storefront URL |
| `SSLCOMMERZ_STORE_ID` | Conditional | SSLCommerz payment gateway |
| `SSLCOMMERZ_STORE_PASSWORD` | Conditional | SSLCommerz payment gateway |

> **Important**: Do NOT set `NEXTAUTH_SECRET` or `NEXTAUTH_URL` in the storefront
> project — the storefront does not run NextAuth.

### Shared Variables (must be identical)

- `DATABASE_URL` — both zones talk to the same database
- `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` — payment callbacks
- Cookie/signing domains if applicable

## Build Configuration

### Dashboard

```
Framework: Next.js
Root Directory: . (repo root)
Build Command: npm run vercel-build
Output Directory: .next
Install Command: npm install
```

The `vercel-build` script runs:
1. `npm run prisma:generate` — generates Prisma Client
2. `npm run prisma:migrate:deploy` — runs pending database migrations
3. `next build` — builds the dashboard app

### Storefront

```
Framework: Next.js
Root Directory: apps/storefront
Build Command: cd ../.. && npm run prisma:generate && cd apps/storefront && npx next build
Output Directory: .next
Install Command: cd ../.. && npm install
```

> **Critical**: Database migrations run ONLY in the dashboard project.
> The storefront project generates Prisma Client for type-safe queries
> but must NEVER run `prisma migrate deploy`.

## Migration Discipline

1. **Schema changes** are committed to `prisma/schema.prisma` (repo root)
2. **Dashboard deploys first** — it runs `prisma migrate deploy`
3. **Storefront deploys second** — it only regenerates Prisma Client
4. If a migration adds a required column, ensure it has a default value
   or run a data migration before the storefront starts using it

### Deploy Order for Breaking Changes

```
1. Add new column with default value (backward-compatible)
2. Deploy dashboard (runs migration)
3. Deploy storefront (uses new column)
4. Remove old column in a separate migration (if needed)
```

## Multi-Zone Routing

The dashboard zone is the "primary" — it receives all traffic and forwards
storefront requests via `rewrites` in `next.config.ts` and `vercel.json`.

```
Client → Vercel Edge → Dashboard Zone → (rewrite) → Storefront Zone
                    ↑                       ↑
              proxy.ts runs           /store/:slug rewrites to
              (tenant headers)        STOREFRONT_URL/store/:slug
```

### Asset Prefix

The storefront uses `assetPrefix: "/sf"` to avoid `/_next/` collisions.

- Storefront assets: `/sf/_next/static/...`
- Dashboard assets: `/_next/static/...`

Dashboard's `vercel.json` rewrites `/sf/_next/*` to the storefront origin.

## Server Actions

Both zones configure `serverActions.allowedOrigins` to accept requests
from the primary domain. This is already set in each `next.config.ts`.

## Verification Checklist

After deployment:

- [ ] `https://your-domain.com/dashboard` → Dashboard login page
- [ ] `https://your-domain.com/store/demo-store` → Storefront homepage
- [ ] `https://tenant.your-domain.com/` → Storefront (subdomain rewrite)
- [ ] Storefront assets load (check `/sf/_next/static/` paths in Network tab)
- [ ] Dashboard assets load (check `/_next/static/` paths)
- [ ] Store pages render correctly with product data
- [ ] Cart & checkout flow works end-to-end
- [ ] Auth redirect works (unauthenticated → /login)
- [ ] Store switching in dashboard updates selected store correctly
