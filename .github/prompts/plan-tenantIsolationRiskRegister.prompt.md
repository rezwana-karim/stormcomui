## Plan: File-by-file Tenant Isolation Risk Register

This artifact is the “next planning deliverable” after approving the 2-zone (Storefront + Dashboard/API) multi-zone approach. It enumerates concrete, file-level multi-tenant risks (P0–P3) discovered in the current repo, explains impact, and proposes mitigation steps aligned to the upcoming zone split.

### Tenant isolation invariants (must always hold)
- A user with access to Store A must not be able to read/write Store B data by supplying a different storeId in query/body/headers.
- Request headers like x-store-id are routing hints only; they are never sufficient for authorization.
- Any endpoint that accepts a storeId must verify store access using session-bound identity (verifyStoreAccess / hasStoreAccess), not just permissions.
- Public (unauthenticated) endpoints must not expose cross-tenant or PII-bearing data without a proof-of-authorization token.

### Alignment decisions (confirmed)
- /api/orders/[id] should require authentication (no public order detail access).
- Dashboard APIs should use selected_store_id cookie as the default store context, but must still allow explicit storeId overrides when present (always verified).

---

## P0 (Critical) — confirmed authorization/tenant-boundary violations

### P0-A: Unauthenticated order detail disclosure by orderId
- Files
  - src/app/api/orders/[id]/route.ts
    - Explicit unauthenticated path: line 58 (“For unauthenticated users…”) and line 62 uses getOrderById(params.id, storeId || '').
  - src/lib/services/order.service.ts
    - getOrderById: store filter is optional; when storeId is empty, it queries by id only (line 274+).
- Why this is critical
  - Anyone who learns an orderId can fetch full order details (customer, items, store) without auth.
  - Cross-tenant impact: orderId is globally unique and not scoped to store unless storeId is supplied.
- Recommended mitigation
  1) Remove the unauthenticated branch and require a valid session for all reads.
  2) Require store scoping for order reads that return PII: do not allow getOrderById(orderId, '') in any API path.
  3) Ensure the authenticated branch also verifies store access for the provided storeId.

### P0-B: Permission-only API routes accept storeId but do not enforce store access
These routes validate storeId shape, but do not call verifyStoreAccess/requireStoreAccessCheck, enabling cross-tenant reads/writes if the caller has the permission in any store/org.

- Example 1: Coupons
  - src/app/api/coupons/route.ts
    - GET: line 30 reads storeId and line 59 filters by it directly.
      - If storeId is provided, it does not verify the user can access that store.
    - POST: line 116 checks body.storeId exists; it verifies store exists (line 124) but does not verify user-store access before create.
- Example 2: Customers
  - src/app/api/customers/[id]/route.ts
    - GET: line 60 reads storeId, uses it for DB read (line 65) with permission only.
    - PUT: line 92 parses storeId from body and updates customer (line 95) with permission only.
    - DELETE: line 119 reads storeId and deletes with permission only.
- Risk scope
  - The repo has many endpoints where storeId is accepted via query or body; any that lack verifyStoreAccess are potential P0.
- Recommended mitigation
  1) Establish a single pattern for “store-scoped APIs”:
     - For query storeId: apiHandler({ permission, requireStore: true }, ...)
     - For body storeId: introduce requireStoreInBody (new api-middleware option) or a helper wrapper that extracts storeId from request.clone().json() then calls requireStoreAccessCheck.
  2) For every route with storeId input (query or body), enforce store access before reading/writing.
  3) Add a lintable rule-of-thumb in docs: “permission checks do not imply tenant checks.”

### P0-C: Admin-authenticated order read lacks store access verification
- File
  - src/app/api/orders/[id]/route.ts
    - Authenticated branch checks permission orders:read but does not call hasStoreAccess/verifyStoreAccess for the provided storeId before reading order (line 46).
- Recommended mitigation
  - Require store access for authenticated reads as well (same guard as PATCH uses via hasStoreAccess).

---

## P1 (High) — multi-zone blockers / systemic risks

### P1-A: storeId extraction gaps in api-middleware “requireStore”
- File
  - src/lib/api-middleware.ts
    - withApiMiddleware checks options.requireStore by reading storeId from query params only (around line 245+).
- Why it matters
  - Many POST/PATCH endpoints supply storeId in JSON body, so requireStore does not protect them.
- Recommended mitigation
  - Add a centralized extractStoreId(request) utility that:
    - checks query first
    - for non-GET/HEAD, if content-type is JSON, reads from request.clone().json() (storeId field)
  - Update requireStore to use extractStoreId.
  - Standardize routes to accept storeId consistently (prefer query for list/filter endpoints; body for create/update endpoints).

### P1-B: Header-derived store identity used outside storefront trust boundary
- Files / evidence
  - middleware.ts injects x-store-id, x-store-slug, x-store-access-mode (memory citation indicates near lines 293-298).
  - src/app/api/orders/route.ts POST reads x-store-id header (per earlier discovery) and then verifies access via DB.
  - src/lib/subscription/middleware.ts reads x-store-id and warns not to use it as authz.
  - src/lib/security/audit.ts uses headers().get('x-store-id') to populate audit context.
- Risk
  - In multi-zone, cross-origin/proxy boundaries multiply. Header usage must remain “hint-only” and be validated.
- Recommended mitigation
  - Keep x-store-* headers as routing hints; always bind to storeId via verified store access (session + DB).
  - For dashboard APIs, prefer storeId from query/body + verifyStoreAccess rather than headers.

### P1-C: Vercel multi-project migration strategy must avoid “migrate twice”
- Repo constraint
  - Current build pipeline runs Prisma generate/migrate as part of build steps (per earlier repo instructions).
- Multi-zone risk
  - Splitting into dashboard+storefront projects can accidentally run migrations twice, causing failures/locking.
- Recommended mitigation
  - Only one zone (dashboard) runs migrations; storefront zone builds with prisma generate only (or none if no DB).

---

## P2 (Medium) — correctness/perf/operational issues that become worse after zone split

### P2-A: In-memory caches in serverless routes may be inconsistent
- File
  - src/app/api/orders/stream/route.ts
    - storeAccessCache is a module-level Map.
- Risk
  - In serverless/edge scale-out, access cache is per-instance; correctness OK, but it can cause unpredictable load patterns.
- Recommended mitigation
  - Accept as-is (since TTL is short), or replace with a shared cache later if needed.

### P2-B: Tenant context fragmentation (cookie vs query vs headers)
- Files
  - src/lib/get-current-user.ts uses selected_store_id cookie.
  - Many APIs require storeId in query.
  - Storefront routing uses x-store-* headers.
- Risk
  - Bugs during zone split (wrong store context), harder auditing.
- Recommended mitigation
  - Define an explicit TenantContext contract per zone:
    - Storefront zone: store inferred from slug/host; never from dashboard cookie.
    - Dashboard zone: store is explicit (selected_store_id cookie or storeId query/body) and always verified.

---

## P3 (Low) — maintainability / duplication risks

### P3-A: Multiple permission/auth helper paths
- Files
  - src/lib/auth-helpers.ts (permission model)
  - src/lib/get-current-user.ts (store selection + store access)
  - src/lib/api-middleware.ts (wrappers)
- Risk
  - Inconsistent usage produces security drift.
- Recommended mitigation
  - Consolidate into a single “API guard” layer over time (don’t block multi-zone migration on full refactor).

---

## Execution plan (recommended ordering)

### Phase 0: Stop the bleeding (P0 hotfixes)
1) Lock down unauthenticated order detail access in src/app/api/orders/[id]/route.ts.
2) Add store access enforcement to coupons and customers routes (and any other permission-only storeId routes identified).
3) Add store access check to authenticated order GET path.

### Phase 1: Make store scoping hard to get wrong (platform guardrail)
4) Enhance api-middleware to support requireStore for both query and JSON body storeId.
5) Add a simple audit script/checklist: any api route using storeId must call requireStoreAccessCheck (directly or via apiHandler option).

### Phase 2: Multi-zone hardening
6) Ensure x-store-* headers remain routing hints only; validate when used.
7) Ensure only dashboard zone owns /api/auth and main /api; storefront uses its own store-scoped RSC routes.
8) Ensure Prisma migrate runs in only one zone’s pipeline.

### Verification (what to validate after execution)
- Manual security regression checks
  - As a user with Store A access, attempt to call coupons/customers endpoints with Store B storeId; expect 403.
  - Attempt unauthenticated GET /api/orders/{id} without token; expect 401/403.
- Static validation
  - grep for "searchParams.get('storeId')" in src/app/api and ensure each file either uses apiHandler({ requireStore: true }) or performs verifyStoreAccess/hasStoreAccess.
- Runtime validation
  - npm run type-check, npm run lint, npm run build.
