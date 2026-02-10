## Plan: Harden PR 209 for merge

Bring PR #209 (“Theme Editor P0…”) to a merge-ready state by (1) removing committed secrets/artifacts, (2) standardizing `data-section-id` + preview updates, (3) improving a11y surface area that also acts as a stable Playwright “testing contract”, and (4) stabilizing the Playwright suite (reduce strict-mode/timeout flake, correct iframe + postMessage assertions). This plan is based on Issue #201’s P0 acceptance criteria, the `theme-editor/` QA reports, `test-results/` artifacts, and Playwright/Vercel UI best practices.

**Steps**
1. **Reduce PR risk + remove sensitive artifacts**
   1. Remove `.auth/user.json` (contains `next-auth.session-token` cookies) and add `.auth/` to `.gitignore`.
   2. Remove non-product log/debug artifacts currently committed in PR #209 (examples seen in PR file list: `dev-server.log`, `dev-server-test.log`, `comprehensive-test-results.log`, `check-stores-and-routes.mjs`) or move them under a non-shipping folder like `.agent_work/` (and ignore it).
   3. Ensure docs in `theme-editor/` stop referencing committed auth state as a “deliverable” (it’s useful locally, but unsafe as a repo artifact).

2. **Add missing build/env “bootstrap” artifact required by Issue #201**
   1. Add a repo-root `.env.example` reflecting the *actual* required vars (from `.github/copilot-instructions.md`, plus any Theme Editor-specific needs).
   2. Update `docs/THEME-EDITOR-IMPLEMENTATION-PLAN.md` and/or `README.md` to include Windows-friendly setup notes (Prisma not auto-loading `.env.local`, `RESEND_API_KEY` required even as dummy for build, etc.).

3. **Standardize `data-section-id` to match `SectionId`**
   1. Use `SectionId` (from `src/lib/storefront/types.ts` `SectionId`) as the *only* canonical values for `data-section-id` attributes (camelCase like `trustBadges`, `featuredProducts`, `discountBanners`).
   2. Fix the current mismatch where preview visibility logic derives kebab-case IDs in `src/components/storefront/preview-bridge.tsx` `updateSectionContent`, but components use camelCase (e.g., `src/components/storefront/trust-badges.tsx`, `src/components/storefront/discount-banner.tsx`).
   3. Add missing wrappers in `src/app/store/[slug]/page.tsx` so Categories + Featured Products are inside a container with `data-section-id="categories"` and `data-section-id="featuredProducts"` (enables inspector click-to-select + live hide/show in preview).

4. **Editor a11y + stable locator “contract” (accessible locators first + minimal `data-testid`)**
   1. In `src/components/dashboard/storefront/editor/editor-toolbar.tsx` `EditorToolbar`:
      - Add `aria-label` to icon-only buttons (Undo/Redo and sidebar icon button).
      - Make Inspector a real toggle button state via `aria-pressed={inspectorMode}` (and optionally mirror as `data-state="on|off"` for test stability).
      - Wrap the Saved/Unsaved UI in a `role="status"` + `aria-live="polite"` region so autosave updates are announced (and tests can use `getByRole('status')` reliably).
      - Add a few `data-testid` only where role/name may remain ambiguous (e.g., `data-testid="editor-save-status"`, `data-testid="editor-inspector-toggle"`).
   2. In `src/components/dashboard/storefront/editor/preview-pane.tsx` `PreviewPane`:
      - Keep viewport toggle `aria-label`s (already present) and optionally add `data-testid` for each ToggleGroupItem if needed.

5. **Playwright suite stabilization (make failures actionable, remove flake sources)**
   1. Update `e2e/page-objects/theme-editor.page.ts` `ThemeEditorPage`:
      - Replace brittle locators (e.g., `locator('div').filter({ hasText: ... })`, `getByRole('button', { name: /desktop view/i })`) with role/name or `getByTestId` per the new UI contract.
      - For viewport toggles, target their real semantics (likely `role="radio"` with name “Desktop view / Tablet view / Mobile view” from `aria-label`).
      - Replace fixed sleeps (`waitForTimeout`) with web-first assertions (e.g., wait for iframe body ready; wait for `body` in iframe to have `stormcom-inspector-active` class; wait for hero title text to change).
   2. Fix test expectations in `e2e/theme-editor-inspector.spec.ts`:
      - Stop asserting `data-state="on"` unless the UI actually provides it; prefer `aria-pressed` or `data-testid` + attribute check.
      - Use correct section IDs (`trustBadges`, not `trust-badges`; `discountBanners`, etc.).
   3. Fix cross-frame `postMessage` testing:
      - Parent → iframe: assert from inside the frame (via `frameLocator(...).evaluate(...)` and `expect.poll`), not by listening on the parent window.
      - Iframe → parent: parent listener must verify `event.origin === location.origin` (to satisfy security scanning alerts and to avoid false positives).
   4. Remove hard-coded store IDs in `e2e/fixtures.ts`:
      - Discover store ID at runtime (navigate to stores list and pick by slug/name, or add a deterministic “seed store” step in setup).
   5. Generate Playwright storageState at runtime (global setup) instead of committing `.auth/user.json`.

6. **Close PR review blockers**
   1. Address GitHub Advanced Security review threads for missing origin verification in `e2e/theme-editor-inspector.spec.ts` (alerts #159/#160 referenced in PR review comments).
   2. Ensure no other committed secrets remain after cleanup (especially cookies/tokens in any JSON/logs).

**Verification**
- Local build chain (Issue #201 acceptance): `npm install` → create `.env.local` → `npm run prisma:generate` → `npm run type-check` → `npm run lint` → `npm run build`
- E2E stability: run Theme Editor suite only (Chromium) and confirm pass rate improves materially; inspect `test-results/` retries drop.
- Manual UX sanity: toggle Inspector, hover outlines, click-to-select opens correct settings panel; viewport switches; autosave status announces changes.

**Decisions**
- Decision: stabilize + harden for merge first (tests + security + hygiene), then expand scope later.
- Decision: accessible locators first, plus a small number of `data-testid` for ambiguous UI.
- Decision: `data-section-id` values match `SectionId` exactly (camelCase).
- Decision: remove committed `.auth/user.json`; generate storageState during Playwright setup.

Accessibility note: the plan emphasizes improving semantics (`aria-label`, `aria-pressed`, `role="status"`/`aria-live`) because it helps people using assistive tech and makes tests more reliable, but you should still manually verify with tools like Accessibility Insights after the changes.
