## Plan: Storefront themes (live + marketplace)

Fix the core gap first: ensure saved storefront theme settings (CSS variables + custom CSS) apply on **all** live `/store/[slug]/*` routes (not just preview and not just the home page). Then expand the Theme Marketplace with **industry/category** theme packs (E-commerce, Clothing, Electronics, etc.) and keep APIs/types/validation aligned.

**Steps**

### Phase 1 — Make store resolution consistent + safer (blocks Phase 2)
1. Create a server-only helper to resolve a store using route slug + middleware headers:
   - New file: `src/lib/storefront/server/resolve-storefront-store.ts`
   - Logic: ONLY trust `x-store-id` when `x-store-slug === params.slug`; otherwise resolve by `{ slug }` (always include `deletedAt: null`).
2. Update all storefront routes to use the shared resolver so layout + page can’t disagree:
   - `src/app/store/[slug]/layout.tsx`
   - `src/app/store/[slug]/page.tsx`
   - `src/app/store/[slug]/products/page.tsx`
   - `src/app/store/[slug]/products/[productSlug]/page.tsx`
   - `src/app/store/[slug]/categories/page.tsx`
   - `src/app/store/[slug]/categories/[categorySlug]/page.tsx`
3. Apply the same slug/header validation to `generateMetadata` in `src/app/store/[slug]/layout.tsx` (don’t trust `x-store-name` unless the slug matches).

### Phase 2 — Apply theme + custom CSS globally in live storefront
4. In `src/app/store/[slug]/layout.tsx`, parse the storefront config from the resolved store:
   - Reuse `parseStorefrontConfig(...)` from `src/lib/storefront/defaults.ts`
5. Add one layout-level theme injection so every nested route inherits it:
   - Add a wrapper marker like `data-storefront-root`
   - Inject a stable `<style>` tag (e.g., id `stormcom-theme-overrides`) that sets vars on `[data-storefront-root] { ... }`
   - Set both shadcn/Tailwind-style base vars (`--primary`, `--background`, `--radius`, etc.) and mapped vars (`--color-primary`, `--color-background`, etc.)
   - Derive `*-foreground` vars using the same contrast logic as `PreviewBridge`
   - Apply typography vars (`--font-sans`, `--font-heading`) and optional base font size
6. Move `customCSS` injection to layout (stable id like `stormcom-custom-css`) and remove the home-page-only `<style>` from `src/app/store/[slug]/page.tsx`.
7. Optional but recommended: extract shared “theme → CSS variables” generation into a pure utility (e.g., `src/lib/storefront/theme-css.ts`) and reuse it in:
   - live layout injection
   - `src/components/storefront/preview-bridge.tsx` (so preview/live never drift)

### Phase 3 — Add “pre-built theme integrations” (industry packs) + marketplace UX
8. Add industry-oriented built-in templates:
   - Extend `ThemeTemplateId` in `src/lib/storefront/types.ts`
   - Extend Zod enum `templateId` in `src/lib/storefront/validation.ts`
   - Add the templates in `src/lib/storefront/theme-templates.ts`
   - Minimum: E-commerce, Clothing/Fashion, Electronics/Tech (optionally add Beauty, Grocery, Home & Living)
9. Update Theme Marketplace UI:
   - File: `src/components/dashboard/storefront/editor/theme-marketplace-panel.tsx`
   - Keep existing style tabs (Modern/Classic/Minimal/Popular)
   - Add an Industry filter (e.g., Select: All, E-commerce, Clothing, Electronics, etc.)
   - Centralize categories/tags in a shared catalog mapping (e.g., `src/lib/storefront/theme-catalog.ts`) used by both marketplace + selector
10. Ensure the basic theme selector lists the new templates:
   - File: `src/components/dashboard/storefront/theme-selector.tsx`

### Phase 4 — API alignment cleanup
11. Audit `src/app/api/stores/[id]/theme/route.ts` (currently drifts from canonical templates):
   - Option A (preferred): deprecate/remove and rely on `/api/stores/[id]/storefront/*`
   - Option B: make it a thin wrapper that validates/updates the canonical `storefrontConfig`

**Relevant files**
- `src/app/store/[slug]/layout.tsx` — global theme + custom CSS injection; header trust hardening; shared store resolution
- `src/app/store/[slug]/page.tsx` — remove page-only custom CSS injection
- `src/app/store/[slug]/products/page.tsx`, `.../[productSlug]/page.tsx`, `categories/...` — shared store resolution
- `src/components/storefront/preview-bridge.tsx` — optional refactor to shared theme CSS generator + consistent IDs
- `src/lib/storefront/theme-templates.ts`, `types.ts`, `validation.ts` — add new templates + update schema/types
- `src/components/dashboard/storefront/editor/theme-marketplace-panel.tsx` — industry categories + filtering
- `src/app/api/stores/[id]/theme/route.ts` — deprecate or align

**Verification**
1. `npm run type-check`, `npm run lint`, `npm run build`
2. Manual: publish a theme + custom CSS, then verify on home, products list, product detail, categories pages that styling is consistent
3. Preview parity: confirm editor preview (`?preview=true`) still overrides baseline theme correctly
4. Multi-tenant safety: confirm a mismatched header slug can’t cause layout and page data to disagree
5. Accessibility smoke test: spot-check contrast + keyboard/focus under a few light/dark themes using Accessibility Insights

**Decisions (from your answers)**
- Fix live theming globally first
- Implement built-in StormCom templates (no external theming library dependency)
- Validate `x-store-slug` matches route param before trusting `x-store-id`
- Add Industry categories in addition to existing style tabs
