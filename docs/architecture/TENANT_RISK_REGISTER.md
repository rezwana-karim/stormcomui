# Multi-Tenant Risk Register

> Tracks known tenant isolation risks introduced or inherited by the
> multi-zone architecture split. Each risk has an owner, severity,
> current mitigation, and acceptance status.

## Risk Matrix

| ID | Risk | Severity | Mitigation | Owner | Status |
|----|------|----------|------------|-------|--------|
| T-001 | **Forged x-store-id header** — attacker sends a request with a spoofed `x-store-id` header to access another tenant's data | CRITICAL | `isTrustedHeader()` validates that `x-store-slug` matches the route `[slug]` param before trusting `x-store-id`. Direct path access never trusts headers. | Proxy / resolve-storefront-store | ✅ Mitigated |
| T-002 | **Cross-tenant data leakage via direct Prisma query** — query forgets `storeId` / `organizationId` filter | CRITICAL | Convention: all data access MUST filter by tenant identifiers. No automated enforcement yet. | All developers | ⚠️ Convention only — needs automated lint rule |
| T-003 | **Subdomain cache poisoning** — EdgeCache returns wrong store data for a hostname | HIGH | Cache keys use full hostname; TTL is 10 minutes. Stale cache returns wrong store for a brief window after slug/domain changes. | proxy.ts EdgeCache | ⚠️ Accepted (short TTL) — consider distributed KV for production |
| T-004 | **Cross-zone Server Action execution** — storefront zone calls a Server Action that modifies dashboard-owned data | MEDIUM | Server Actions in the storefront zone should be limited to read-only storefront operations. `serverActions.allowedOrigins` constrains which origins can invoke them. | Storefront zone config | ⚠️ Needs enforcement via review convention |
| T-005 | **Custom domain verification bypass** — a merchant registers a domain they don't own and receives traffic for it | MEDIUM | Domain verification via DNS TXT record check before activation. Currently manual process. | Store settings / admin | ⚠️ Manual verification — needs automated DNS check |
| T-006 | **Theme editor XSS via customCSS** — merchant injects `<script>` via the custom CSS field | HIGH | CSS sanitization on save; `<style>` tag injection (not `<script>`). DOMPurify-level sanitization not yet applied to CSS values. | Storefront-engine / theme system | ⚠️ Partial mitigation — audit custom CSS sanitization |
| T-007 | **Storefront zone accessing database directly** — storefront zone should not own migrations or have direct schema mutation access | LOW | Storefront zone does not include Prisma migrations. Read-only database access via shared Prisma client. Schema migrations owned exclusively by dashboard zone. | Architecture convention | ✅ By design |
| T-008 | **Session token leakage across zones** — JWT cookie readable by storefront zone code | LOW | NextAuth JWT is httpOnly, SameSite=Lax. Storefront zone does not import NextAuth. Cookie is present on storefront requests (same parent domain) but not programmatically accessible. | Auth architecture | ⚠️ Accepted — storefront should not need auth tokens |

## Escalation Protocol

1. **CRITICAL risks** must be mitigated before production deployment
2. **HIGH risks** should have a remediation plan with a deadline
3. **MEDIUM risks** are tracked and reviewed quarterly
4. **LOW risks** are accepted with documentation

## Review Cadence

- This register MUST be reviewed on every PR that touches:
  - `proxy.ts`
  - `packages/shared/src/headers.ts`
  - `packages/shared/src/tenant.ts`
  - Any storefront or dashboard data-access layer
  - Database schema changes (Prisma migrations)

---

*Last updated: Phase 3 — Multi-zone scaffold*
