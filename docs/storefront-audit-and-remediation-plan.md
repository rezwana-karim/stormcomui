# StormComUI — Storefront Audit & Remediation Plan

## Overview

This document is the consolidated audit and remediation plan for the StormComUI storefront subsystem. It synthesizes findings from the repository and the two analysis documents provided earlier: "Comprehensive Review & Implementation Plan for StormComUI Storefront Improvements.md" and "Storefront implementation review.md".

It focuses on three layers: Database, API, and UI/Editor, and includes prioritized remediation tasks, quick wins, a validation checklist, and example code snippets to get started.

---

## Executive summary

StormComUI has a solid foundation: a typed `StorefrontConfig`, modular per-section editors, server-side validation (Prisma + zod), and shadcn UI components. The codebase already uses the Next.js App Router and server components, which makes migration to Next.js 16 features feasible.

Major gaps that increase risk and impede a Shopify-style theme editor are:
- No persisted draft/version model for storefront edits
- No server-stored section ordering (sectionOrder)
- Missing cache and revalidation strategy (revalidateTag + KV/Redis)
- Editor save/publish flows still relying on client fetches rather than Next.js 16 server actions

These cause UX, operational and security risks (stale content, accidental overwrites, lack of audit/rate limits). The recommended incremental approach is: introduce a `StorefrontDraft` model and endpoints (or server actions), add `sectionOrder` and `configVersion` to `Store`, implement cache + revalidation, migrate editor saves to server actions, and add rate-limiting + audit logging.

---

## Detailed findings (by layer)

### Database

- Finding: No `StorefrontDraft` model for saving in-progress edits.
  - Evidence: Repo docs and schema commentary; storefront config stored in `Store.storefrontConfig` JSON column.
  - Impact: Edits only persist when saved/published; no preview/publish flow or history.
  - Severity: High

- Finding: `storefrontConfig` lacks `sectionOrder` and `configVersion`.
  - Impact: Hard to support reordering and migrations.
  - Severity: High

- Finding: RateLimit/AuditLog tables exist but are not used by storefront endpoints.
  - Impact: No DB-level abuse control or audit trail for config changes.
  - Severity: Medium

### API

- Finding: Single `/api/stores/[id]/storefront` endpoint merges full config; no draft/publish endpoints.
  - Impact: Overwrite risk, no safe preview/publish workflow.
  - Severity: High

- Finding: No revalidation/tag-based cache invalidation currently used.
  - Impact: Stale content served to customers after edits.
  - Severity: High

- Finding: Permission checks exist but CSRF and rate-limiting are not enforced for mutable operations.
  - Impact: Potential abuse and lack of accountability.
  - Severity: Medium

### UI / Editor

- Finding: Per-section editors exist (HeroEditor, SectionsEditor, etc.), but there is no unified drag‑and‑drop editor, inspector or live iframe preview.
  - Impact: Suboptimal merchant UX compared to Shopify-style editor.
  - Severity: Medium

- Finding: Editors use client fetches instead of Next.js 16 server actions.
  - Impact: Extra client-server plumbing, increased latency and complexity.
  - Severity: Medium

### DevOps / Performance

- Finding: No documented cache layer or tag-based revalidation strategy; Vercel KV/Redis integration recommended but not implemented.
  - Impact: Higher DB load and slower propagation of changes.
  - Severity: High

- Finding: Build requires `RESEND_API_KEY` even in dev (instantiated at module load).
  - Impact: Developer friction; CI/build failures if missing.
  - Severity: Medium

### Security

- Finding: Multi-tenancy scoping is present in current endpoints but must be enforced consistently on any new endpoints.
  - Impact: Risk of data leakage if new endpoints aren't properly scoped.
  - Severity: High

- Finding: Missing CSRF protections and rate-limiting for mutable storefront operations.
  - Impact: Increased attack surface and potential for abuse.
  - Severity: High

### Testing

- Finding: Repo has no automated test suite for these flows. Docs recommend Playwright and unit tests for merge logic but are not implemented.
  - Impact: Higher regression risk.
  - Severity: Medium

---

## Prioritized remediation plan (ranked)

Note: All new DB/API ops must enforce tenant scoping by `storeId` and user membership.

1) Create `StorefrontDraft` Prisma model + migration (Rank #1)
- Goal: Persist in-progress edits to enable draft/preview/publish workflow.
- Effort: 4–8 hours
- Risk: Low (additive)
- Files: `prisma/schema.prisma`, new API routes or server action files, migration + `prisma:generate`.

2) Add `sectionOrder` and `configVersion` to `Store` model (Rank #2)
- Goal: Persist ordering and allow safe config migrations.
- Effort: 4 hours
- Risk: Low–Medium (requires a migration/backfill strategy)
- Files: `prisma/schema.prisma`, `src/lib/storefront/*` (types + mergeWithDefaults), storefront API.

3) Add draft & publish endpoints (or server actions) (Rank #3)
- Goal: Provide `/draft` endpoints to save drafts and `/publish` to atomically publish updates.
- Effort: 6–10 hours
- Risk: Medium (must ensure atomic publish and permissions)
- Files: `src/app/api/stores/[id]/storefront/draft/route.ts`, `.../publish/route.ts` or server actions under dashboard editor.

4) Extend zod/type schemas to support `sectionOrder` and visibility flags (Rank #4)
- Goal: Allow editor to send ordering and per-section visibility.
- Effort: 4 hours
- Risk: Low
- Files: `src/lib/storefront/*` (types and zod schema), `src/app/api/stores/[id]/storefront/route.ts`.

5) Implement caching + revalidation (Rank #5)
- Goal: Use read-through cache (Vercel KV or Redis) and `revalidateTag('storefront:{storeId}')` on publish.
- Effort: 6–12 hours
- Risk: Medium
- Files: `src/lib/cache.ts` (new), storefront GET handler, publish handler.

6) Migrate editor saves to Next.js 16 server actions (Rank #6)
- Goal: Replace client fetch saves with `'use server'` actions and `useOptimistic` for immediate UI feedback.
- Effort: 8–16 hours
- Risk: Medium
- Files: `src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx`, editor components, `src/app/actions/storefront.ts`.

7) Enforce rate-limiting & audit logging (Rank #7)
- Goal: Prevent abuse and record important actions in `AuditLog`.
- Effort: 4–8 hours
- Risk: Low–Medium
- Files: storefront update/publish handlers, `src/lib/rateLimit.ts`.

8) Add unit tests & Playwright e2e for merge/draft/publish flows (Rank #8)
- Goal: Prevent regressions in merge logic and editor flows.
- Effort: 8–16 hours
- Risk: Low
- Files: `tests/*`, `package.json` devDeps.

---

## Critical example snippets (to implement in PRs)

Prisma model for `StorefrontDraft` (add to `prisma/schema.prisma`):

```prisma
model StorefrontDraft {
  id         String   @id @default(cuid())
  storeId    String
  configJson Json
  status     String   @default("draft")
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@index([storeId, updatedAt])
  @@map("storefront_drafts")
}
```

Add fields to `Store` model (example):

```prisma
model Store {
  id                      String   @id @default(cuid())
  storefrontConfig        Json
  storefrontConfigVersion Int      @default(1)
  sectionOrder            String[]?
  // ...existing fields...
}
```

Publish endpoint (pseudo TypeScript, atomic transaction):

```ts
// src/app/api/stores/[id]/storefront/publish/route.ts
export async function POST(req, { params }) {
  const { storeId } = params;
  const user = await requireAuth(req);
  // permission check
  const draft = await prisma.storefrontDraft.findUnique({ where: { storeId } });
  if (!draft) return new Response('No draft', { status: 404 });

  await prisma.$transaction([
    prisma.store.update({ where: { id: storeId }, data: { storefrontConfig: draft.configJson, storefrontConfigVersion: { increment: 1 } } }),
    prisma.storefrontDraft.delete({ where: { storeId } }),
    prisma.auditLog.create({ data: { userId: user.id, storeId, action: 'publish_storefront', meta: {} } })
  ]);

  revalidateTag(`storefront:${storeId}`);
  await KV.del(`storefront:${storeId}:config`);

  return NextResponse.json({ ok: true });
}
```

Read-through cache helper (pseudo `src/lib/cache.ts`):

```ts
export async function getStorefrontConfig(storeId: string, preview = false) {
  if (preview) {
    const draft = await prisma.storefrontDraft.findUnique({ where: { storeId } });
    return draft?.configJson ?? fetchPublished();
  }
  const key = `storefront:${storeId}:config`;
  const cached = await KV.get(key);
  if (cached) return JSON.parse(cached);
  const config = await fetchPublished();
  await KV.set(key, JSON.stringify(config), { ex: 60 });
  return config;
}
```

Server action example (save draft):

```ts
// src/app/actions/storefront.ts
'use server';
import { prisma } from '@/lib/prisma';
import { revalidateTag } from 'next/cache';

export async function saveStorefrontDraft(storeId: string, config: StorefrontConfig, userId: string) {
  // permission checks
  await prisma.storefrontDraft.upsert({ where: { storeId }, update: { configJson: config }, create: { storeId, configJson: config } });
  revalidateTag(`storefront:${storeId}`);
}
```

---

## Quick wins (3)

1. Add `.env.example` with `RESEND_API_KEY=re_dummy_key_for_build` and document it in `README.md` (0.5–1h).
2. Insert `AuditLog` creation in existing storefront PATCH/PUT handlers so every change is logged (1–2h).
3. Add optional `sectionOrder` to TypeScript types and zod schema (front-end can start sending order) without DB migration yet (2–3h).

---

## Validation checklist & local run steps

Required `.env.local` keys:

```
DATABASE_URL="file:./dev.db"  # or postgres url
NEXTAUTH_SECRET="development-secret-at-least-32-chars"
NEXTAUTH_URL="http://localhost:3000"
EMAIL_FROM="noreply@example.com"
RESEND_API_KEY="re_dummy_key_for_build"
```

Commands (Windows-friendly):

```bash
npm install
npm run prisma:generate
# run migrations (ensure env loaded)
npm run prisma:migrate:dev
npm run type-check
npm run lint
npm run build
npm run dev
```

Verification after changes:
- `npm run type-check` passes
- `npm run lint` passes (warnings acceptable)
- `npm run build` succeeds
- `prisma:generate` run after schema changes
- Manual: save a draft, verify `/api/stores/[id]/storefront/draft` returns it, publish and confirm `store.storefrontConfig` updated and revalidation executed

---

## Actionable next steps (first sprint)

1. Add `.env.example` and update README. (quick win)
2. Implement `StorefrontDraft` model + migration + `prisma:generate`.
3. Implement draft upsert + GET and publish POST endpoints (or server actions) with permission checks.
4. Add `sectionOrder` handling in types and zod schemas and update `mergeWithDefaults` logic.
5. Implement a simple KV-backed `src/lib/cache.ts` and wire GET to use it, honoring preview token.
6. Convert one editor (HeroEditor) to use a server action for saves as a pilot.
7. Add AuditLog writes and a rate-limit check in publish/update flows.
8. Add unit tests for merge logic and a Playwright smoke test for draft->publish flow.

---

## Notes on tenant safety

- Always scope queries by `storeId` (and `organizationId` where applicable) and enforce membership checks.
- Prefer upsert keyed by `storeId` for single-draft-per-store semantics or allow multiple drafts with `draftId` and an `isPublished` flag.
- Use `revalidateTag('storefront:${storeId}')` for targeted invalidation where possible.

---

## Contact / offer

I can produce exact PRs for any of the prioritized tasks above. Recommended first PR: add `StorefrontDraft` model + migration and a minimal draft save/get route (low risk, foundational). Reply with which PR you want and I'll generate the patch.

---

*Report generated and saved to this repository path: `docs/storefront-audit-and-remediation-plan.md`.*
