## Plan: Finalize PR #239 Theme Editor P2

Finalize and merge PR #239 by hardening Theme Import/Export and Custom CSS against schema drift, invalid configs, and accessibility/UX gaps. The core theme is: one canonical `StorefrontConfig` contract (types + zod), enforced consistently in the editor, draft save, publish, and version restore—so bad JSON can’t break workflows or leak into production.

**Steps**

### Phase 0 — Baseline & scope lock
1. Confirm the exact PR #239 branch/commit being reviewed and list the changed files vs main. *Depends on repo checkout state.*
2. Lock intended behavior (per your answers): import replaces the entire current config; export/import covers the full storefront config; IDs are preserved when present and generated only when missing.

### Phase 1 — Single source of truth for config validation
3. Choose the canonical shape: align to the real `StorefrontConfig` in `src/lib/storefront/types.ts`, plus the constraints currently enforced in `src/app/api/stores/[id]/storefront/route.ts` (hex colors, URL formats, max string sizes, `customCSS` max length).
4. Consolidate schema into a shared module (e.g., `src/lib/storefront/validation.ts`) exporting:
   - Full config schema (for import / draft save / publish / restore)
   - Partial update schema (for PATCH-like updates)
   - Normalization helper (IDs: preserve when present; generate if missing; optionally de-dupe collisions)
5. Remove or refactor the currently-unused `src/lib/storefront/schema.ts` so the repo doesn’t have conflicting schema definitions.

### Phase 2 — Import/Export hardening in the editor toolbar
6. Update `EditorToolbar` import to:
   - Use an in-DOM file input (hidden) triggered by the menu item (instead of `document.createElement('input')`) for a more testable and accessible flow
   - Enforce file size limits before parsing
   - Validate imported JSON via the shared schema and display actionable errors
   - Normalize/generate missing IDs using the repo’s existing `createId()` pattern
   - Replace editor state (do not merge) and clear undo/redo history to prevent “undo to pre-import” surprises
7. Add a first-class editor action (e.g., `replaceConfig`/`importConfig`) exposed via `useAppearanceEditor` that calls the zustand store’s `resetConfig`, marks dirty, and clears temporal history.
8. Update export to:
   - Sanitize filename robustly (avoid path separators/unsafe chars)
   - Ensure the exported payload matches the shared schema’s current version (and, if needed, bump/normalize `version`)

### Phase 3 — Server-side protection (draft + publish + versions)
9. Tighten `PUT /api/stores/[id]/storefront/draft` to validate the draft payload against the shared full config schema (not only “is object”), returning structured zod error details on 400.
10. Validate draft config in `POST /api/stores/[id]/storefront/publish` before publishing so invalid drafts cannot be made live.
11. Validate version restore payloads in `POST /api/stores/[id]/storefront/versions` (restore-to-draft) against the shared schema.
12. Harden JSON parsing in the read endpoints so corrupted JSON in DB doesn’t cause 500s:
   - `GET /api/stores/[id]/storefront/draft`
   - `GET /api/stores/[id]/storefront/versions`
   Return a safe fallback plus a clear error indicator for UI.

### Phase 4 — Custom CSS: UX/a11y + actually applying it
13. Replace `window.confirm` in `CustomCSSEditor` close behavior with a shadcn `AlertDialog`-style confirmation so the flow is keyboard/screen-reader friendlier and consistent with the rest of the app.
14. Make Monaco labeling programmatically determinable:
   - Fix `Label htmlFor` mismatch in `InlineCustomCSSEditor`
   - Add `aria-label` and/or `aria-labelledby`/`aria-describedby` for the Monaco editor container
15. Enforce `customCSS` length limits in the UI (matching the API max) with clear error messaging.
16. Ensure the editor’s CSS value stays in sync when `value` changes externally (e.g., after import, undo/redo, reset).
17. Implement actual rendering of `theme.customCSS`:
   - Live storefront: inject a `<style>` tag (text node, not `dangerouslySetInnerHTML`) from the parsed config so published CSS takes effect for customers
   - Preview iframe: update/create the same `<style>` tag when config changes arrive over `postMessage` so users see CSS changes immediately

### Phase 5 — Tests & regression coverage (Playwright)
18. Extend existing theme editor tests (prefer `e2e/theme-editor.spec.ts`, or a dedicated `e2e/theme-editor-import-export.spec.ts`) with coverage for:
   - Import flow (upload JSON; verify a deterministic config change such as hero title in preview)
   - Invalid import (shows toast/error; config remains unchanged)
   - Custom CSS persistence (assert draft-save request body includes `theme.customCSS`, and/or preview contains the injected style tag)
19. Keep export tests lightweight (or Chromium-only) since download assertions can be flaky across browsers; prioritize import + persistence which are higher value.

### Phase 6 — Documentation alignment & PR readiness
20. Update docs to remove inconsistencies and avoid absolute claims:
   - `docs/THEME_EDITOR_COMPLETION_REPORT.md` (Next.js version, “100% complete” wording, and accessibility claims)
   - `docs/THEME_IMPORT_EXPORT_GUIDE.md` (explicitly state import replaces config; ID behavior; file size limits; mention schema validation)
21. Re-run project validation:
   - `npm run type-check`, `npm run lint`, `npm run build`
   - `npm run test:e2e -- e2e/theme-editor*.spec.ts`
22. Manual verification checklist:
   - Import/export works with keyboard only
   - Import error handling is understandable
   - Custom CSS editor is usable with keyboard and does not trap focus
   - Custom CSS affects both preview and published storefront
   - Run an accessibility scan (e.g., Accessibility Insights) on the editor page and fix obvious violations
23. Final PR hygiene:
   - Ensure `package-lock.json` changes are strictly required for the new dependency
   - Confirm no unrelated files are included
   - Convert PR from Draft → Ready and request review

**Relevant files**
- `src/components/dashboard/storefront/editor/editor-toolbar.tsx` — hardened export/import; call replace/reset action
- `src/components/dashboard/storefront/editor/appearance-editor-context.tsx` — expose a replace/import action; clear temporal history on import
- `src/lib/stores/appearance-editor-store.ts` — add a dedicated replace/reset action if needed; ensure dirty + temporal behavior is correct
- `src/components/dashboard/storefront/editor/custom-css-editor.tsx` — a11y labeling, close confirmation, max-length enforcement, state sync
- `src/components/dashboard/storefront/editor/theme-settings-panel.tsx` — ensure integration and constraints match
- `src/app/api/stores/[id]/storefront/draft/route.ts` — validate full config schema; harden GET JSON parsing
- `src/app/api/stores/[id]/storefront/publish/route.ts` — validate draft before publishing
- `src/app/api/stores/[id]/storefront/versions/route.ts` — validate restore; harden GET JSON parsing
- `src/app/api/stores/[id]/storefront/route.ts` — extract/reuse schema definitions (avoid drift)
- `src/app/dashboard/stores/[storeId]/appearance/editor/page.tsx` — confirm draft-first parsing behavior
- `src/components/storefront/preview-bridge.tsx` — apply custom CSS updates in preview
- `src/app/store/[slug]/page.tsx` (and/or storefront shell components) — inject published custom CSS
- `src/lib/storefront/defaults.ts` — `parseStorefrontConfig`, defaults, and existing ID generation usage
- `src/lib/storefront/types.ts` — canonical data shape
- `docs/THEME_EDITOR_COMPLETION_REPORT.md` — fix inconsistencies/claims
- `docs/THEME_IMPORT_EXPORT_GUIDE.md` — reflect real behavior and constraints
- `e2e/theme-editor.spec.ts`, `e2e/theme-editor-inspector.spec.ts`, `e2e/page-objects/theme-editor.page.ts` — extend safely

**Verification**
- Local commands: `npm run type-check`, `npm run lint`, `npm run build`, `npm run test:e2e -- e2e/theme-editor*.spec.ts`
- Browser verification: open the editor route, run through import, save, publish, and ensure preview + live storefront reflect `customCSS`
- Accessibility verification: keyboard-only pass + run Accessibility Insights on editor UI

**Decisions**
- Import replaces entire config (not merge)
- Import/export cover full storefront config
- Preserve IDs when present; generate only when missing
- Priority is merge-readiness for PR #239; Phase 4 items (AI/App Embeds/marketplace) are explicitly out of scope for this PR
