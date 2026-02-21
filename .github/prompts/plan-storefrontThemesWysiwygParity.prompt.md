## Plan: Storefront themes + WYSIWYG editor parity

Ship **6 brand-new, modern, business-category themes** (new template IDs + new design systems) and make the visual editor **truly WYSIWYG** by aligning live storefront rendering with `config.sectionOrder`, adding the missing `content` section renderer, and standardizing **preview vs live** theme/custom CSS behavior—while **keeping both editors** (tabbed “live” editor + visual draft/publish editor) and documenting the differences.

### Non-negotiables (per requirement)

- **Keep existing themes as-is** (no breaking changes, no edits to current template definitions).
- New themes **do not need to be based on** the default template(s).
- New themes must be **modern** and must support:
   - **Light + dark mode**
   - WCAG-minded accessibility (contrast, focus visibility, semantics)
   - Responsive/mobile-first layout
   - **Reduced motion** support (`prefers-reduced-motion`)
   - **RTL readiness** (no left/right assumptions)
   - Strong performance budgets (minimal JS, lazy loading, avoid heavy animation)
   - Configurable brand tokens (colors, type scale, spacing)

**Target categories (confirmed):** Electronics/Tech, Fashion/Apparel, Beauty, Food & Beverage, Furniture/Home, Wellness/Fitness

### New templates (v2) to add (proposed naming)

Create **new** template IDs (do not reuse `electronics`, `fashion`, etc.):

1. **Electronics/Tech** → `electronics-neo`
2. **Fashion/Apparel** → `fashion-editorial`
3. **Beauty** → `beauty-luxe`
4. **Food & Beverage** → `food-fresh`
5. **Furniture/Home** → `furniture-scandi`
6. **Wellness/Fitness** → `wellness-calm`

These are placeholders; rename if you prefer a different convention. The key point is **new IDs** for new themes.

---

### Steps

1) **Lock requirements + acceptance criteria**
   1. Define “done” for: theme selection, preview fidelity, section reorder parity, draft/publish/version flows, permissions, and preview/live CSS parity.
   2. Define “done” for new themes specifically:
      - design-token contract (light+dark, typography scale, spacing scale)
      - category-appropriate section defaults
      - accessibility gates (contrast + keyboard)
      - performance gates (image strategy, motion limits)
   3. Decide what to do with current home-page sections that are *not in config* (“New Arrivals”, “Best Sellers”) before making home rendering fully dynamic (see Step 4.3).

2) **Design + build 6 brand-new modern themes (v2) (keep legacy untouched)**
   1. **Research & moodboard (patterns only, no copying)**
      - Use inspirational references to extract patterns for: homepage storytelling, category navigation, product-card density, trust placement, review presentation, and mobile IA.
      - Recommended sources (already validated as accessible for reference):
        - Shopify design examples & tips (trust, hierarchy, typography restraint): https://www.shopify.com/blog/best-ecommerce-sites
        - NNGroup product page guidelines (must-have PDP blocks, comparison, reviews): https://www.nngroup.com/articles/ecommerce-product-pages/
        - Awwwards ecommerce inspiration (modern layouts, editorial typography; be cautious on usability/perf): https://www.awwwards.com/websites/ecommerce/
   2. **Define the “Theme v2 token contract” (backwards compatible)**
      - Decide how dark mode is represented in config (recommended approach):
        - add optional `theme.colorSchemes.light` and `theme.colorSchemes.dark` blocks (keep existing `theme.colors` as a valid fallback)
        - add a `theme.colorMode` (or equivalent) runtime toggle with default `light`
      - Ensure reduced-motion is handled via CSS only (avoid JS), and all non-essential motion is disabled when `prefers-reduced-motion: reduce`.
      - Ensure RTL readiness: avoid directional icons without mirroring, avoid layout assumptions, and use logical properties where possible.
   3. **Write 6 theme specs (1 per category)**
      - For each category, produce a short spec covering:
        - palette (light/dark), typography pairing, radius + elevation, imagery style
        - PLP grid density + filter UI
        - PDP layout (gallery, options, reviews, trust/returns/shipping surfaces)
        - where “content/storytelling” sections fit (brand story, ingredients, materials, sizing guides)
   4. **Implement new template definitions (new IDs)**
      - Add 6 new template entries alongside existing ones.
      - Do not modify legacy template configs.
      - Ensure switching templates preserves `customCSS` (already done in `ThemeSelector` — keep it).
   5. **Add template thumbnails/previews**
      - Add lightweight, optimized preview thumbnails (static images, compressed).
      - Ensure any preview images are decorative (empty alt) unless they convey meaning.
   6. **Update theme picker UX**
      - Add a “Modern (v2)” grouping and keep current templates under “Legacy”.
      - Add filtering by category and tags (e.g., “Editorial”, “Minimal”, “Bold”, “Calm”).
   7. **Compatibility & migrations**
      - Define how existing stores using legacy templates are unaffected.
      - Define the switching behavior legacy ↔ v2:
        - preserve `customCSS`
        - normalize missing tokens via defaults
        - do not delete unknown fields (forward compatibility)

3) **Theme QA gates (before WYSIWYG refactors land)**
   1. For each v2 theme, run a quick checklist:
      - light + dark palettes meet contrast expectations (manual + tooling)
      - keyboard focus visible on all interactive elements
      - reduced-motion behavior verified
      - mobile layouts verified (navigation, hero, product cards)
      - “trust” surfaces present (returns, shipping, payment methods, reviews)

4) **Honor `config.sectionOrder` on the live storefront home page**
   1. Refactor `src/app/store/[slug]/page.tsx` to render sections by iterating `config.sectionOrder` and dispatching to renderers (instead of hard-coded order).
   2. Ensure every reorderable/hideable section has a stable `data-section-id` that matches the config IDs (so PreviewBridge hide/show CSS works consistently).
   3. Resolve “New Arrivals” / “Best Sellers” mismatch:
      - Recommended: make them first-class config sections so they can be reordered/hidden/previewed, or remove them from default home layout if they’re intentionally fixed.

5) **Implement missing section renderer(s) — minimum: `content`**
   1. Add a storefront renderer for the existing `content` section (it already exists in schema/registry/defaults/editor, but is not rendered on the live storefront).
   2. Add `content` into default section ordering and/or into specific v2 themes’ defaults.

6) **Make preview actually WYSIWYG (live updates beyond Hero)**
   1. Implement a single preview-config provider/hook that listens to `stormcom:configUpdate` once and exposes the latest config.
   2. Update storefront sections to read config from that hook in preview mode (so Hero isn’t the only one live-updating).
   3. For areas that are currently server markup on the home page (notably categories/featured products), extract them into client components that:
      - receive server-fetched data
      - subscribe to preview config for presentation changes

7) **Fix preview vs live CSS parity**
   1. Align base font-size scoping (preview should match live’s `[data-storefront-root]` behavior so `rem` sizing matches).
   2. Align the custom CSS style-tag id between preview and live (so add/remove/edit behaves identically).
   3. Verify theme/custom CSS injection is consistent across all storefront pages (layout-level behavior).

8) **Keep both editors, but document + add guardrails**
   1. Document the two flows clearly in-product and/or docs:
      - Tabbed editor → writes **live** config via `/api/stores/[id]/storefront`
      - Visual editor → autosaves **draft** via `/draft`, publishes via `/publish`, history via `/versions`
   2. Validate both are using the same canonical schema (`storefrontConfigSchema`) and consistent semantics.

9) **Browser automation test plan (Playwright) + manual checklist**
   1. Visual editor E2E use cases: theme switch, live preview updates, reorder sections, autosave draft, publish, discard draft, version restore, publish restored version.
   2. Permission use cases: staff can save draft but cannot publish (expect 403).
   3. New v2 theme coverage:
      - select each v2 template and verify the homepage renders key landmarks/heading structure
      - verify dark mode (if a runtime toggle exists) and reduced-motion behavior
      - basic RTL smoke check (at minimum: `dir="rtl"` doesn’t break nav/layout; no clipped text)
   4. Accessibility checks in tests: skip link works, keyboard reachability, dialogs have accessible names, storefront heading structure remains sane.

---

### Relevant files (high-signal)
- `src/lib/storefront/theme-templates.ts` — theme ids + metadata
- `src/lib/storefront/theme-css.ts` — server-safe CSS variable generation (theme tokens, contrast vars, base font-size)
- `src/components/dashboard/storefront/theme-selector.tsx` — “Featured themes” UX and filtering
- `src/app/store/[slug]/layout.tsx` — layout-level theme/custom CSS injection (preview vs live parity)
- `src/app/store/[slug]/page.tsx` — refactor to render by `config.sectionOrder`
- `src/lib/storefront/defaults.ts` — default section order + per-theme defaults
- `src/lib/storefront/section-registry.ts` — ensure registry matches what storefront can render
- `src/lib/storefront/validation.ts` — canonical Zod schema, size limits, import normalization
- `src/components/storefront/preview-bridge.tsx` — preview update mechanics + CSS parity fixes
- `src/app/api/stores/[id]/storefront/draft/route.ts`, `/publish/route.ts`, `/versions/route.ts` — draft/publish/history
- `src/lib/store-permissions.ts` — draft vs publish permissions

---

### Verification
1. Manual: for each v2 theme, verify editor preview matches live after publish.
2. Parity: reorder sections → preview order changes immediately → live order matches after publish.
3. WYSIWYG: confirm at least hero, trust badges, categories, featured products, newsletter update without refresh in preview.
4. Security/robustness: corrupted/invalid drafts must not publish; version restore must validate schema.
5. Performance: ensure live storefront remains SSR-first; preview updates don’t cause excessive re-render churn.

---

### Research notes (inputs used for this plan)

- Shopify: ecommerce design examples & conversion-focused tips (trust, visual hierarchy, limited fonts, clear navigation): https://www.shopify.com/blog/best-ecommerce-sites
- Shopify: ecommerce website development guide (mobile responsiveness, search/filtering emphasis): https://www.shopify.com/blog/ecommerce-website-design
- NNGroup: UX guidelines for ecommerce product pages (must-have blocks, comparisons, reviews, add-to-cart feedback): https://www.nngroup.com/articles/ecommerce-product-pages/
- Awwwards: ecommerce inspiration gallery (use for layout/typography inspiration; validate usability + performance carefully): https://www.awwwards.com/websites/ecommerce/

---

### Decisions captured
- Create 6 **brand-new** category-led themes using **new template IDs** (keep legacy templates unchanged).
- Make home rendering dynamic via `config.sectionOrder`.
- Preview should be fully live-updating (WYSIWYG).
- Keep both editors (live tabbed + draft/publish visual), but document and guardrail.