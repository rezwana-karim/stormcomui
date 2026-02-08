# StormCom Theme Editor: Implementation Plan & Tasks

This document consolidates findings from the comprehensive review and the consolidated plan, and provides a prioritized implementation plan, user stories, business logic, test matrix, and UI/UX fixes for the Shopify-style Theme Editor feature.

Repository context:
- Branch: `copilot/merge-plan-prompt-files` (analysis and implementation were performed here)
- Key editor files (already present): `src/components/dashboard/storefront/editor/*` (10 files), `src/components/storefront/preview-bridge.tsx`, `src/hooks/use-autosave.ts`

---

## Executive summary

The repository contains a near-complete implementation of a Shopify-style visual theme editor (split-pane layout, iframe preview bridge, DnD, undo/redo, theme settings). Key gaps to address before shipping:
- Automated tests (unit/integration/E2E) are missing
- Build verification issues in dev environment (Prisma CLI / env vars)
- Inspector mode needs visual polish and full coverage across sections
- Some planned features deferred (block-level editing, media picker, draft/publish workflow)

This document outlines the P0/P1/P2 tasks, user stories, business logic, testing plan, and recommended MCP/tool verification steps.

---

## P0 – Critical (Ship-blocking / High value)

- [ ] Fix build & environment
  - Ensure `.env.local` includes `RESEND_API_KEY` (required for dev builds) and other env vars from repo README.
  - Install Prisma CLI before running `npm run prisma:generate`.
  - Verify: `npm ci && npm run prisma:generate && npm run build`

- [ ] Live preview reliability & inspector polish
  - Goal: `preview-pane.tsx` ↔ `preview-bridge.tsx` must reliably apply theme updates and highlight hovered sections.
  - Files to check/modify: `src/components/dashboard/storefront/editor/preview-pane.tsx`, `src/components/storefront/preview-bridge.tsx`, `src/components/dashboard/storefront/editor/editor-sidebar.tsx`.
  - Acceptance criteria: Updates debounce <= 300ms, preview applies CSS variables, inspector shows hover outline for all `data-section-id` elements.
  - MCP verification: `mcp_next-devtools_browser_eval` to open editor, toggle inspector, click in preview and confirm `STORMCOM_SELECT_SECTION` messages.

- [ ] Autosave wired & undo/redo reliability
  - Goal: `use-autosave` is connected and undo/redo work across editors.
  - Files: `src/hooks/use-autosave.ts`, `src/components/dashboard/storefront/editor/appearance-editor-context.tsx`, `editor-toolbar.tsx`.
  - Acceptance: Autosave status displayed; undo/redo keyboard shortcuts (Ctrl+Z/Ctrl+Shift+Z) and toolbar buttons work.
  - Tests: Unit tests for autosave invocation and undo/redo stack behavior.

- [ ] Remove committed artifacts / repo hygiene
  - Files to remove from git and add to `.gitignore`: `memory/`, `*.context.md`, `lint-output.txt`, large chat replay files.

---

## P1 – High priority (User-facing features / Quality)

- [ ] Section DnD & reorder
  - Goal: Allow users to reorder sections via drag-and-drop in the sidebar, with live preview update.
  - Files: `sortable-section.tsx`, `editor-sidebar.tsx`, update `StorefrontConfig` schema to include `sectionOrder`.
  - Acceptance: Drag handles keyboard-accessible, reorder persisted and reflected in preview.
  - Tests: E2E drag-and-drop flow with Playwright.

- [ ] Section Add/Remove & Visibility toggle
  - Files: `editor-sidebar.tsx`, `appearance-editor-store.ts` (store actions), `section-settings-panel.tsx`.
  - Acceptance: Add Section modal (Command-style), hide/show via Eye toggle, remove with confirmation.
  - Tests: Integration + E2E for add/remove/hide flows.

- [ ] Theme Settings: color schemes & typography
  - Goal: Expose color schemes, typography, and layout controls in the sidebar.
  - Files: `theme-settings-panel.tsx`, `color-picker.tsx`, `lib/storefront/types.ts` (colorSchemes), `defaults.ts`.
  - Acceptance: Scheme selection applies to preview; color picker supports presets and contrast checking.
  - Tools: `mcp_shadcn_get_add_command_for_items` if adding new shadcn components.

---

## P2 – Medium priority (Polish / Enhancements)

- [ ] Block-level editing (deferred in implementation)
  - Files: `block-list.tsx`, `sortable-block.tsx`, modify `StorefrontConfig` to include `blocks` per section.
  - Tests: Integration & E2E for block CRUD and reorder.

- [ ] Media picker & Image library
  - Files: `media-picker.tsx` (new), integrate with existing storefront image components.
  - Notes: Consider Unsplash/Pexels API for free image library (opt-in).

- [ ] Version history / Draft & Publish
  - Files: migration scripts + API changes, UI for draft/publish workflow.
  - Tests: Integration: Publish flow and rollback.

---

## User Stories (Examples)

- As a store admin I can see a live preview of my storefront while editing so I don’t need to guess how changes look.
- As a designer I can reorder sections with keyboard or drag handles and see the preview update in real-time.
- As a content editor I can undo accidental changes with Ctrl+Z and recover previous state.
- As an operations engineer I can run `npm run prisma:generate` after installing Prisma to reproduce CI build locally.

---

## Business Logic Notes

- All edits should be saved as Draft by default; Publish must be an explicit action.
- Multi-tenant data access: Always filter by `organizationId` and `userId` for any API operations (follow repository multi-tenant rule).
- Autosave should not publish; it writes a draft snapshot and keeps undo/redo intact.
- Guard postMessage bridge with `event.origin` and origin validation; accept messages only for same-origin preview.

---

## Testing Matrix

- Unit tests (Vitest/Jest):
  - `appearance-editor-store.ts` actions, undo/redo stack, save error handling
  - `use-autosave.ts` debounce & cleanup
  - `use-keyboard-shortcuts.ts`

- Integration tests: (React testing library)
  - Preview message dispatch and store update
  - EditorToolbar interactions (undo/redo, save)

- E2E tests (Playwright):
  - Open editor → change hero text → confirm preview shows change
  - Reorder sections → verify order persists after save
  - Inspector mode: click preview element → settings panel opens

---

## MCP & Tooling Recommendations (for reviewers and implementers)

- Use `mcp_next-devtools_browser_eval` for automated browser-based verification of flows (preview updates, inspector clicks, drag/drop). Example flows can be recorded as test steps.
- Use `mcp_shadcn_get_add_command_for_items` when adding new shadcn UI components to ensure consistent component scaffolding.
- Use `mcp_microsoft_pla_browser_click` in debug sessions to simulate user interactions during exploratory verification.

---

## Quick Setup & Verification Steps for Contributors

1. Create `.env.local` (copy `.env.example` if exists) and ensure `RESEND_API_KEY` has a dummy value for local builds.
2. Install deps: `npm ci`
3. Generate Prisma client: `npx prisma generate` or `npm run prisma:generate`
4. Type-check: `npm run type-check`
5. Start dev: `npm run dev` and open `/dashboard/stores/<id>/appearance/editor`
6. Run Playwright E2E for editor flows: `npx playwright test --project=chromium`

---

## Links & References
- Consolidated plan: `.github/prompts/plan-comprehensive-shopify-theme-editor.prompt.md`
- Comprehensive review: `COMPREHENSIVE_REVIEW_ANALYSIS.md`
- UX screenshots: `docs/shopify-theme-editor-ui-ux/`

---

If this looks good I can:
1. Create granular issues (one per P0/P1 task) and link them to this epic
2. Open a PR template suggestion for editor changes
3. Create Playwright test skeletons for P0 verification

/cc @CodeStorm-Hub
