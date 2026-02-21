# Architecture Decision Log

> Last updated: 2026-02-22

## ADR-001: Two-Zone Split (Storefront + Dashboard)

**Date:** 2026-02-22
**Status:** Accepted
**Deciders:** Architecture team

### Context

StormCom is a multi-tenant SaaS e-commerce platform currently running as a single Next.js application. As the codebase grows (~1,900+ TS files, 580+ npm packages), build times increase and deployment coupling becomes a bottleneck. Storefront traffic patterns (high read, public, cacheable) differ significantly from dashboard patterns (authenticated, write-heavy, lower volume).

### Decision

Split into two Next.js 16 zones:
1. **Dashboard zone** (primary) — merchant admin + API + auth
2. **Storefront zone** (secondary) — tenant-facing public store

Use Next.js Multi-Zones pattern with `assetPrefix` and `rewrites` to route between zones.

### Consequences

**Positive:**
- Independent build/deploy cycles
- Smaller bundle per zone
- Better scaling characteristics
- Clearer security boundary (public vs authenticated)

**Negative:**
- Cross-zone navigation requires hard navigation (no SPA transitions)
- Shared code must be extracted to packages
- Additional deployment complexity (two Vercel projects)
- Header propagation across zones needs careful handling

### Alternatives Considered

- **Micro-frontends with Module Federation:** Too complex for current team size
- **Separate API-only zone:** Not enough API traffic to justify third zone yet
- **Database-per-tenant:** Premature optimization; defer until query patterns stabilize

---

## ADR-002: Single NextAuth Instance in Dashboard Zone

**Date:** 2026-02-22
**Status:** Accepted

### Context

NextAuth manages authentication via JWT strategy with email magic links and credential-based login. The storefront is mostly public-facing and doesn't need authenticated session access for browsing.

### Decision

Keep NextAuth exclusively in the dashboard zone. The storefront zone does not depend on dashboard session. Store identity comes from URL params and proxy-set headers, not from session.

### Consequences

- Storefront doesn't need `NEXTAUTH_SECRET` or session infrastructure
- Customer authentication (if needed later) can use a separate, lightweight session mechanism
- Dashboard API routes remain the single source of truth for authenticated operations

---

## ADR-003: Proxy Migration (middleware.ts → proxy.ts)

**Date:** 2026-02-22
**Status:** Accepted

### Context

Next.js 16 deprecates the `middleware` file convention and renames it to `proxy`. The docs explicitly state: "you should not attempt relying on shared modules or globals" in the proxy file.

### Decision

Migrate `middleware.ts` → `proxy.ts` using the official codemod:
```bash
npx @next/codemod@canary middleware-to-proxy .
```

Additionally, refactor the proxy to:
1. Remove in-memory `EdgeCache` (global state in proxy is unreliable)
2. Keep only two responsibilities: tenant routing and auth gating
3. Use the cache-related code as best-effort only with explicit warnings

### Consequences

- Aligns with Next.js 16.1.6 conventions
- Removes deprecation warnings
- More reliable proxy behavior without global state assumptions

---

## ADR-004: npm Workspaces Monorepo

**Date:** 2026-02-22
**Status:** Accepted

### Context

Need a monorepo structure to share code between dashboard and storefront zones. Options: npm workspaces, pnpm workspaces, Turborepo, Nx.

### Decision

Use npm workspaces (already using npm per `package-lock.json`) with Turborepo for build orchestration.

Structure:
```
apps/dashboard/    — current app moved here
apps/storefront/   — new storefront app
packages/shared/   — types, constants, contracts
packages/ui/       — shared shadcn-ui primitives
packages/storefront-engine/ — storefront config/rendering
```

### Consequences

- Minimal tooling change (npm is already in use)
- Turborepo provides caching and parallel builds
- Internal packages use `"exports"` field, no build step (Next.js transpiles)

---

## ADR-005: Storefront Asset Prefix `/sf`

**Date:** 2026-02-22
**Status:** Accepted

### Context

Multi-Zones require unique `assetPrefix` per zone to avoid `_next` asset path collisions.

### Decision

- Dashboard zone: no assetPrefix (default `/_next/`)
- Storefront zone: `assetPrefix: '/sf'` → assets served at `/sf/_next/`

Dashboard zone adds a rewrite rule to forward `/sf/_next/*` to storefront zone.

### Consequences

- No asset file collision between zones
- Dashboard proxy handles asset forwarding transparently
- Next.js 15+ no longer needs the additional internal rewrite for assetPrefix

---

## ADR-006: Dashboard Owns Database, Storefront Prefers API

**Date:** 2026-02-22
**Status:** Accepted

### Context

Both zones need store and product data. Options:
1. Both zones share Prisma client (shared DB)
2. Dashboard owns DB; storefront reads via API
3. Both zones have own databases (data sync required)

### Decision

Dashboard zone owns the database and runs all migrations. Storefront zone prefers to consume dashboard API for data.

**Exception:** If storefront needs DB access for SEO-critical pages (product detail, open graph), it may use a read-only DB connection via `packages/db` with a strict Data Access Layer (DAL) that enforces tenant filtering.

### Consequences

- Clear ownership of data and migrations
- Storefront latency depends on API performance (acceptable for SSR)
- SEO exception allows fast page loads for critical paths
- DAL prevents accidental cross-tenant data access

---

## ADR-007: Cross-Zone Link Component

**Date:** 2026-02-22
**Status:** Accepted

### Context

Next.js Multi-Zones docs state: "Links to paths in a different zone should use an `a` tag instead of the Next.js `<Link>` component." Developers might accidentally use `<Link>` for cross-zone navigation.

### Decision

Create a `CrossZoneLink` component that renders a standard `<a>` tag and provides a clear API for cross-zone navigation. Lint rules can warn against `<Link>` usage for known cross-zone paths.

### Consequences

- Consistent cross-zone navigation
- Avoids broken prefetch/soft navigation attempts
- Clear developer intent when linking across zones
