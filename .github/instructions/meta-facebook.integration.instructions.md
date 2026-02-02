---
applyTo: "src/app/api/integrations/facebook/**"
---

# Meta (Facebook) Integration — Path-specific Copilot instructions

These instructions apply to files under `src/app/api/integrations/facebook/**` and any paths that implement Facebook/Meta integration logic. Use them when authoring code, tests, or docs that touch this integration.

Summary
- Goal: Implement and harden Meta (Facebook) Shop integration: webhook-first architecture (replace polling), bi-directional order sync, catalog sync, webhook health monitoring, and CI/Dev validation.
- Priority files to inspect and fix: `src/app/api/integrations/facebook/catalog/route.ts`, `src/app/api/integrations/facebook/orders/poll/route.ts`.

Required tooling and patterns
- Use `sequentialthinking` for planning complex, multi-step changes. Produce an explicit numbered thought-plan (4–8 steps) before editing code.
- Use `memory` to persist intermediate findings (console errors, missing env values, failing endpoints) across the session so later tasks can reuse them.
- Use `next-devtools` to reproduce UI flows, capture browser console messages, and verify end-to-end behavior against the running dev server.
- Use `shadcn` to generate exact shadcn CLI commands when missing UI components are required.
- Use `runSubagent` for deep background research (e.g., Meta API docs, example webhook flows, or long-running data-migration planning). Provide the subagent a clear prompt referencing `facebook-integration-tasks.md`.
- Use `todo` to create and keep an up-to-date task list for every multi-step change; include file paths and PR acceptance criteria in each item.
- Consult `github` (or equivalent actions API docs) when changes touch CI/workflows or when verifying workflow run status after a PR.

Operational checklist (follow in order)
1. Plan: call `sequentialthinking` and produce a step-by-step plan. Persist the plan summary to `memory`.
2. Local reproduce: run type-check & lint. Start the dev server and use `next-devtools` to reproduce the failing flows; save console logs to `memory`.
3. Small iterative edits: fix `catalog/route.ts` and `orders/poll/route.ts` one at a time; keep commits small and descriptive.
4. Replace polling: prefer webhook receivers + background jobs or queue-based processing. If a background worker is required, document the design in a `todo` item and attach acceptance tests.
5. UI work: if a UI component is missing or inconsistent, call `shadcn` to get the exact add command and include it in the PR.
6. Validation: re-run type-check, lint, and `next-devtools` end-to-end verification. Record results in `memory`.
7. CI check: verify GitHub Actions runs via `github` and fix any workflow breakage before requesting a final review.

Prompts and examples for agents
- "Use `sequentialthinking` to outline a 6-step plan to convert `orders/poll/route.ts` into a webhook receiver plus background job. Persist errors to `memory` and produce a `todo` with task-level acceptance criteria."
- "Run `next-devtools` to open the dev site, navigate to the Facebook integration UI, reproduce the order sync, capture console messages, and save them to `memory`. Return a succinct failure summary."
- "When a UI component is missing, call `shadcn` to get the exact add command and then run the returned CLI command locally to add the component."

Repository context and constraints
- Follow repository conventions (Next.js App Router, TypeScript, Prisma singleton in `src/lib/prisma.ts`, multi-tenancy filters). Do not change auth/session invariants without explicit reviewer sign-off.
- If the work requires environment variables, add placeholders to `.env.local` (do not commit secrets) and list them in a description.

References
- `facebook-integration-tasks.md` (root of repo) — use as the canonical task spec for this integration.
- `.github/copilot-instructions.md` — repository-wide guidance and conventions.

When to escalate
- Request human review if fixes modify core auth, membership, or multi-tenancy filtering logic.

Safety and privacy
- Never persist secrets into `memory` or repository files. Use `memory` for ephemeral diagnostics only.
