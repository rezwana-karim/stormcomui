# Plan: Shopify-Inspired Appearance Editor Overhaul

**TL;DR**: Transform StormCom's single-column, tab-based appearance editor into a Shopify-inspired split-pane visual editor with live preview, drag-and-drop section management, undo/redo, autosave, viewport switching, and enhanced design controls. The existing codebase has a solid foundation (9 section editors, typed config system, @dnd-kit + zustand already installed), but is missing **3 critical npm packages** (`zundo`, `react-resizable-panels`, `react-colorful`), the **shadcn resizable** component, a **zustand editor store**, **postMessage preview bridge**, and a **`sectionOrder` config field**.

> ⚠️ **Key correction from live research**: Previous docs incorrectly state `zundo` is installed — it is **NOT**. Need `npm install zundo react-colorful` and `npx shadcn@latest add resizable`.

---

## Phase 1 — State Management Foundation (Priority: P0)

**Goal**: Migrate from raw `useState` to `zustand + zundo` temporal store, enabling undo/redo and centralized state.

1. **Install missing packages**:
   - `npm install zundo` (undo/redo temporal middleware for zustand)
   - No new install needed for zustand (v5.0.9 already installed)

2. **Create zustand editor store** at `src/lib/stores/appearance-editor-store.ts`:
   - Wraps `StorefrontConfig` in a zustand store using `temporal` middleware from `zundo` (limit: 50 states)
   - Actions: `updateConfig()`, `updateSection()`, `setDirty()`, `resetToDefaults()`, `save()` (async)
   - Derived accessors: `canUndo`, `canRedo`, `isDirty`, `isSaving`
   - Reference existing pattern from [`src/lib/stores/cart-store.ts`](src/lib/stores/cart-store.ts) (270 lines, using `create<T>()(persist(...))`)

3. **Create editor context provider** at `src/components/dashboard/storefront/editor/appearance-editor-context.tsx`:
   - Compound component pattern per [vercel-composition-patterns](../skills/vercel-composition-patterns\SKILL.md): context interface with `state`, `actions`, `meta`
   - All 9 child editors consume context via `useAppearanceEditor()` hook instead of receiving props
   - Eliminates prop-drilling from current [`appearance-editor.tsx`](../../src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx) (line 88-378)

4. **Refactor existing [`appearance-editor.tsx`](src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx) (378 lines)**:
   - Remove `useState` for config/isSaving/hasChanges (lines 88-110)
   - Remove `updateConfig` useCallback (line 113)
   - Replace with `<AppearanceEditorProvider initial={initialConfig}>` wrapping all children
   - Keep server component page.tsx unchanged (auth + data fetch)

5. **Add keyboard shortcuts hook** at `src/hooks/use-keyboard-shortcuts.ts`:
   - `Ctrl+S` → save, `Ctrl+Z` → undo, `Ctrl+Y` / `Ctrl+Shift+Z` → redo
   - Hook into zustand store's `undo()` / `redo()` from `temporal.getState()`
   - Passive event listener per `rerender-move-effect-to-event` rule

---

## Phase 2 — Split-Pane Layout + Live Preview (Priority: P0)

**Goal**: Replace single-column tab layout with Shopify-like sidebar + preview split pane.

6. **Install split-pane dependency**:
   - `npx shadcn@latest add resizable` (installs `react-resizable-panels` + shadcn wrapper — `ResizablePanelGroup`, `ResizablePanel`, `ResizableHandle`)

7. **Create new editor layout** at `src/components/dashboard/storefront/editor/editor-layout.tsx`:
   - `<ResizablePanelGroup direction="horizontal">` with 2 panels:
     - Left panel (40%, min 320px): Section sidebar + settings drill-down
     - Right panel (60%): Live preview pane
   - On mobile (< 768px): Collapse to full-width tabs with optional preview toggle

8. **Create section sidebar** at `src/components/dashboard/storefront/editor/section-sidebar.tsx`:
   - Vertical sortable list replacing 8 horizontal tabs
   - Group sections into zones: Header, Body, Footer (per Shopify's pattern)
   - Each section row: Drag handle (`GripVertical`), name, visibility toggle (`Eye`/`EyeOff`), actions menu (duplicate, remove)
   - "Add Section" button at bottom → opens `Command` dialog (shadcn `command.tsx` already installed)
   - Clicking a section → drills into settings panel (replaces sidebar list with settings form + back button)

9. **Add `sectionOrder` to `StorefrontConfig`**:
   - Modify [`src/lib/storefront/types.ts`](src/lib/storefront/types.ts) (line 274): Add `sectionOrder: string[]` field
   - Update [`src/lib/storefront/defaults.ts`](src/lib/storefront/defaults.ts): Add default order array `['hero', 'trustBadges', 'categories', 'featuredProducts', 'testimonials', 'brands', 'newsletter', 'discountBanners']`
   - Add `enabled?: boolean` to sections that lack it (Hero already has it; add to `categories`, `featuredProducts`, `brands`, etc.)
   - Update Zod validation schema in [`src/app/api/stores/[id]/storefront/route.ts`](src/app/api/stores/[id]/storefront/route.ts) (lines 23-195)
   - Update `parseStorefrontConfig()` and `mergeWithDefaults()` for backward compat

10. **Implement drag-and-drop** in section sidebar:
    - Use `@dnd-kit/core` + `@dnd-kit/sortable` (already installed, pattern from [`data-table.tsx`](src/components/data-table.tsx) lines 6-22, 121, 315, 487, 515)
    - `DndContext` → `SortableContext` with `verticalListSortingStrategy`
    - On `onDragEnd`: call `arrayMove()` to reorder `sectionOrder`, update zustand store

11. **Create preview pane** at `src/components/dashboard/storefront/editor/preview-pane.tsx`:
    - **Phase 2A (MVP) — Component-based**: Render a scaled-down `<StorefrontPreview config={config} />` component directly (using same storefront rendering components from `src/components/storefront/`)
    - Container: `overflow: hidden` + `transform: scale()` + `pointer-events: none` to prevent interaction
    - Read section order from config and render in dynamic order
    - **Phase 2B (Later) — Iframe-based**: Create dedicated preview route at `src/app/store/[slug]/preview/page.tsx` with `postMessage` bridge for real-time config updates

12. **Add viewport switcher** to editor toolbar:
    - Create `editor-toolbar.tsx` with `ToggleGroup` (shadcn `toggle-group.tsx` is installed)
    - Three modes: `Monitor` (desktop, 100%), `Tablet` (768px), `Smartphone` (375px)
    - Controls width of preview container
    - Show undo/redo buttons with disabled state, save button with unsaved indicator

---

## Phase 3 — DnD in Sub-Editors + Autosave (Priority: P1)

**Goal**: Add drag-and-drop to item-level reordering within editors, plus autosave.

13. **Add DnD to item arrays** (all use existing `@dnd-kit`):
    - [`discount-banners-editor.tsx`](src/components/dashboard/storefront/discount-banners-editor.tsx): Reorder banners (max 5)
    - [`trust-badges-editor.tsx`](src/components/dashboard/storefront/trust-badges-editor.tsx): Reorder badges (max 6)
    - [`testimonials-editor.tsx`](src/components/dashboard/storefront/testimonials-editor.tsx): Reorder testimonials
    - [`social-proof-editor.tsx`](src/components/dashboard/storefront/social-proof-editor.tsx): Reorder brand logos
    - [`footer-editor.tsx`](src/components/dashboard/storefront/footer-editor.tsx): Reorder link groups

14. **Implement autosave with debounce**:
    - Create `src/hooks/use-autosave.ts` using `setTimeout` (no need for `use-debounce` — simple 3-second debounce)
    - Status indicator: "Saving...", "All changes saved at HH:MM", "Unsaved changes"
    - Don't autosave during active drag operations
    - Add `beforeunload` guard when `isDirty` is true

15. **Dynamic imports for tab content** (per `bundle-dynamic-imports` rule):
    - Lazy-load each section editor using `React.lazy()` + `<Suspense>` with skeleton fallback
    - Only the active section's editor loads; reduces initial bundle size

---

## Phase 4 — Design System Depth (Priority: P2)

**Goal**: Match Shopify's color scheme and typography sophistication.

16. **Install enhanced color picker**:
    - `npm install react-colorful` (1.5KB, accessible, no deps)
    - Create `src/components/dashboard/storefront/editor/color-picker.tsx` wrapping `react-colorful` with hex input + preset swatches
    - Replace all `<input type="color">` instances in theme-selector (line ~225), discount-banners-editor, hero-editor, newsletter-editor

17. **Implement color scheme system**:
    - Define `ColorScheme` interface in types.ts: `id`, `name`, `background`, `headingText`, `bodyText`, `linkColor`, `accentColor`, `buttonBackground`, `buttonText`
    - Add `colorSchemes: ColorScheme[]` to `ThemeSettings`
    - Add per-section `colorSchemeId?: string` to each section config
    - Start with 3 default schemes (Light, Dark, Accent)

18. **Enhance typography system**:
    - Expand `TypographySettings` beyond `fontSize: 'small' | 'base' | 'large'`
    - Add font family picker (Google Fonts API query, or a curated list of 20 web-safe fonts)
    - Add heading presets (H1-H6): size, line-height, letter-spacing, text-case
    - Per-role fonts: body, heading, accent

19. **Add section templates/presets**:
    - Define `SectionPreset` registry with preview thumbnails
    - When adding a section, show preset options per section type
    - Pre-populate section config from preset

---

## Phase 5 — Accessibility & Polish (Priority: P2-P3)

20. **Accessibility audit and fixes**:
    - Add skip links: "Skip to editor sidebar", "Skip to preview"
    - Add `aria-label` to all icon-only buttons (drag handles, toggles, viewport buttons)
    - Add `role="status"` / `aria-live="polite"` for save state indicator
    - Add `aria-pressed` to viewport toggle buttons
    - Focus management: auto-focus heading when drilling into section settings

21. **Shortcuts dialog**:
    - Create `keyboard-shortcuts-dialog.tsx` triggered by `?` key
    - Display all available shortcuts (Ctrl+S, Ctrl+Z, Ctrl+Y, Shift+↑/↓)
    - Use shadcn `Dialog` component

22. **Theme template expansion**:
    - Add 3-5 industry-specific templates with preview images (Fashion, Food, Electronics, Beauty, General)
    - Template apply confirmation dialog with before/after preview
    - JSON export/import of StorefrontConfig for sharing themes

---

## New Dependencies Required

| Package | Purpose | Installed? | Install Command |
|---------|---------|-----------|----------------|
| `zundo` | Undo/redo temporal middleware for zustand | ❌ No | `npm install zundo` |
| `react-colorful` | Lightweight accessible color picker | ❌ No | `npm install react-colorful` |
| shadcn `resizable` | Split-pane panel wrapper (installs `react-resizable-panels`) | ❌ No | `npx shadcn@latest add resizable` |

## Existing Dependencies Leveraged

| Package | Current Use | New Use |
|---------|-------------|---------|
| `zustand` v5.0.9 | Cart store only | Appearance editor store |
| `@dnd-kit/*` | data-table rows, image-upload | Section reordering, item reordering |
| shadcn `toggle-group` | — | Viewport switcher |
| shadcn `command` | — | Section picker dialog |
| shadcn `dialog` | testimonials/brands CRUD | Shortcuts dialog, template confirm |

## Key Files Modified

| File | Change |
|------|--------|
| [`src/lib/storefront/types.ts`](src/lib/storefront/types.ts) | Add `sectionOrder`, `enabled`, `colorSchemeId`, expand `TypographySettings` |
| [`src/lib/storefront/defaults.ts`](src/lib/storefront/defaults.ts) | Add default section order, update merge logic |
| [`src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx`](src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx) | Major refactor: remove useState, wrap in provider, split-pane layout |
| [`src/app/api/stores/[id]/storefront/route.ts`](src/app/api/stores/[id]/storefront/route.ts) | Update Zod schema for new fields |
| [`src/app/store/[slug]/page.tsx`](src/app/store/[slug]/page.tsx) | Dynamic section ordering from `sectionOrder` |
| All 9 storefront editors | Consume context instead of props |

## New Files Created

| File | Purpose |
|------|---------|
| `src/lib/stores/appearance-editor-store.ts` | Zustand + zundo temporal store |
| `src/components/dashboard/storefront/editor/appearance-editor-context.tsx` | Context provider (compound component pattern) |
| `src/components/dashboard/storefront/editor/editor-layout.tsx` | Split-pane container |
| `src/components/dashboard/storefront/editor/section-sidebar.tsx` | DnD sortable section list |
| `src/components/dashboard/storefront/editor/preview-pane.tsx` | Live preview with viewport control |
| `src/components/dashboard/storefront/editor/editor-toolbar.tsx` | Undo/Redo/Save/Viewport buttons |
| `src/components/dashboard/storefront/editor/color-picker.tsx` | Enhanced color picker |
| `src/components/dashboard/storefront/editor/keyboard-shortcuts-dialog.tsx` | Shortcuts reference |
| `src/hooks/use-keyboard-shortcuts.ts` | Global shortcut handler |
| `src/hooks/use-autosave.ts` | Debounced autosave |

## Verification

1. `npm run type-check` — zero errors after all type changes
2. `npm run lint` — zero errors (warnings acceptable)
3. `npm run build` — successful production build
4. Manual: Open editor → verify split-pane renders, DnD reorders sections, undo/redo works, viewport switches preview width, autosave triggers after 3s, keyboard shortcuts (Ctrl+S, Ctrl+Z) work
5. Manual: Verify existing storefront page at `/store/[slug]` still renders correctly with new `sectionOrder` field (backward compat with missing field)
6. API: `PATCH /api/stores/{id}/storefront` with `sectionOrder` field validates correctly

## Decisions

- **Component-based preview over iframe** for Phase 2 MVP — faster to implement, no postMessage bridge needed, can upgrade to iframe later
- **Zustand + zundo over useReducer** — zustand is already in the project, zundo provides undo/redo with zero custom code
- **shadcn resizable over CSS Grid** — consistent with the project's shadcn-ui convention, provides drag-to-resize handle
- **Vertical sidebar over horizontal tabs** — matches Shopify's proven drill-down navigation, better for displaying many sections
- **Section ordering via ordered array** rather than per-section `order: number` — simpler reordering logic with `arrayMove()`
- **Phased approach** — Phase 1+2 (state + layout) delivers 70% of the impact; Phases 3-5 are incremental polish
