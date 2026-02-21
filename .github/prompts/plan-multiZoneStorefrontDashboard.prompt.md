## Plan: Multi-zone split (storefront + dashboard)

Incrementally split StormCom into two Next.js 16 “zones” (separate Vercel projects) while hardening tenant isolation. Keep the current app as the routing “primary” (dashboard + API + NextAuth) and move tenant-facing storefront routes into a dedicated storefront app. Route between apps using Next.js Multi-Zones patterns (assetPrefix + rewrites) and migrate `middleware.ts` → `proxy.ts` per Next.js 16.1.6 file conventions.

**Steps**

### Phase 0 — Decisions + safety rails (1–2 days)
1. Confirm the initial zone boundary is strictly path-based: tenant storefront under `/store/*` (plus subdomain/custom-domain root rewriting to `/store/{slug}/*`), and merchant dashboard under `/dashboard/*`. *Blocks later phases*
2. Confirm “single NextAuth instance” lives in dashboard zone only (keeps `/api/auth/*` in one place). Storefront remains mostly public initially; it may read store identity headers but should not depend on dashboard session.
3. Add an architecture docs folder (e.g., `docs/architecture/`) to capture: zone ownership map, routing contracts (`x-store-*` headers), tenant context rules, and a decision log.

### Phase 1 — Next.js 16 routing layer alignment (Proxy migration) (0.5–1 day)
4. Migrate root routing file to Next.js 16 Proxy convention: rename `middleware.ts` → `proxy.ts` and rename the exported function to `proxy` (use Next codemod for consistency). *Depends on Phase 0*
5. Refactor Proxy logic to be “routing-only” and matcher-scoped:
   - Keep two responsibilities only: (a) tenant host → `/store/{slug}` rewrite + header injection, and (b) auth-gating for dashboard paths.
   - Ensure Proxy does not rely on in-memory globals for correctness (Next.js proxy docs warn against relying on globals); treat any caching as best-effort only.

### Phase 2 — Stand up monorepo + shared packages (no behavior change) (2–4 days)
6. Convert repo to a workspace/monorepo layout suitable for Vercel multi-project builds:
   - `apps/dashboard` (current app moved here)
   - `apps/storefront` (new app)
   - `packages/*` for shared code
7. Extract stable shared packages first (low-risk):
   - `packages/shared` for shared types/constants (tenant header names, SectionId types, etc.)
   - `packages/ui` for shared primitives that are truly cross-zone
   - `packages/storefront-engine` for `src/lib/storefront/**` and `src/components/storefront/**` when ready
8. Create a single DB client package only if both zones truly need Prisma. Prefer: dashboard owns DB, storefront consumes public APIs. If storefront must read DB for SEO pages, add `packages/db` with Prisma client + strict DAL.

### Phase 3 — Create the Storefront zone app (3–6 days)
9. Scaffold `apps/storefront` as a clean Next.js 16 App Router project.
10. Move tenant storefront route tree into `apps/storefront`:
   - `src/app/store/[slug]/*` (layout + pages)
   - storefront components + config rendering code
11. Set `assetPrefix` in the storefront app to a unique value (e.g., `/sf`) to avoid `_next` asset conflicts with the dashboard zone.

### Phase 4 — Route traffic to storefront zone (Multi-Zones rewrites) (2–4 days)
12. In the dashboard zone, add rewrites to send storefront paths to the storefront zone deployment:
   - Route `/store/:path*` to storefront origin
   - Route storefront assets `/{assetPrefix}/_next/:path*` to storefront origin
13. Keep host-based tenant resolution in dashboard zone Proxy:
   - On subdomain/custom domain requests, rewrite the pathname to `/store/{slug}{pathname}` and set `x-store-id`, `x-store-slug`, `x-store-access-mode` headers.
   - Let the path-based rewrite (step 12) forward that request to storefront zone.
14. Enforce cross-zone navigation rule: storefront links to `/dashboard/*` must use `<a>` (not Next `<Link>`) per Multi-Zones guidance.

### Phase 5 — Tenant isolation hardening (ongoing, but start before go-live) (5–10 days)
15. Define a single canonical TenantContext contract and enforce it everywhere:
   - Store identity is derived from URL param `slug` plus validated headers (header trust boundary: only trust `x-store-id` when it matches slug)
   - Authorization never trusts `x-store-id` alone; it must be validated against the authenticated user’s memberships/permissions.
16. Introduce a DAL for DB access (server-only) and refactor the highest-risk API routes first:
   - Replace header-only `x-store-id` requirements with either route params (`/api/stores/{storeId}/...`) or verified slug + lookup.
   - Consolidate `withStoreAccess` / `verifyStoreAccess` usage so all write operations require explicit authorization.
17. Create an inventory (“risk register”) of all tenant context reads:
   - grep for `x-store-id`, `selected_store_id`, direct `prisma.*` in routes/actions
   - categorize by risk: public vs authenticated, read vs write, header vs param vs cookie.

### Phase 6 — Vercel multi-project deployment (2–5 days)
18. Create two Vercel projects pointing at `apps/dashboard` and `apps/storefront`.
19. Ensure consistent environment variables across both projects (especially anything related to cookie/signing domains).
20. Ensure migrations run exactly once:
   - dashboard project runs `prisma migrate deploy`
   - storefront project does not run migrations (and ideally does not require DB access)
21. If you use Server Actions in storefront and the storefront zone is a different origin internally, configure `experimental.serverActions.allowedOrigins` appropriately.

**Relevant files**
- `middleware.ts` (to be replaced by) `proxy.ts` — tenant host routing + dashboard auth gate
- `src/app/store/[slug]/layout.tsx`, `src/app/store/[slug]/page.tsx` — primary storefront zone candidates
- `src/app/dashboard/**` — dashboard zone surface
- `src/app/api/auth/[...nextauth]/route.ts` and `src/lib/auth.ts` — single NextAuth instance ownership
- `src/lib/storefront/server/resolve-storefront-store.ts` — header trust boundary for store resolution
- `src/lib/store-url.ts` — link generation depends on `x-store-access-mode`
- `src/lib/prisma.ts` — Prisma singleton (decide whether it stays dashboard-only)
- `src/lib/api-middleware.ts`, `src/lib/get-current-user.ts`, `src/lib/auth-helpers.ts` — tenant context + authz consolidation targets
- `package.json`, `scripts/build.js`, `vercel.json` — migration/build concerns when splitting projects

**Verification**
1. Local: each app runs `npm run dev` in its own folder and builds with `npm run build` (dashboard also runs Prisma generate).
2. Type safety: `npm run type-check` at repo root (or a workspace task that runs both apps).
3. Lint: `npm run lint` (both apps).
4. Manual routing checks:
   - `tenant1.localhost:3000/` lands on tenant storefront
   - `/store/{slug}` works without subdomain
   - `/dashboard` redirects to `/login` when unauthenticated
   - After login, `/dashboard` works and store switching still selects correct store
5. Production: verify asset loading avoids collisions (storefront assets are served under its assetPrefix and rewritten correctly).

**Decisions**
- Included: 2-zone split (storefront + dashboard) on Vercel multi-project, incremental migration.
- Included: migrate `middleware.ts` → `proxy.ts` to align with Next.js 16.1.6 file conventions.
- Excluded for now: separate API-only zone, separate admin zone, database-per-tenant strategy.

**Further Considerations**
1. Store lookup latency: move subdomain→store mapping from “proxy fetch to internal API” toward an edge-friendly fast lookup (Edge Config/KV) to keep Proxy routing fast and reliable.
2. Long-term isolation: evaluate DB-level protections (Postgres RLS) once DAL is in place and query patterns stabilize.
3. UI coupling: formalize a shared “CrossZoneLink” helper so the `<a>` rule is consistently applied across the codebase.
