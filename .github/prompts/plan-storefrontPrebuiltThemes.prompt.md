## Plan: Import two pre-built storefront themes

Add 2 new **Modern** theme templates derived from the external repos **dapper-divine-design** and **aura-style-co**, and extend StormCom’s theme system to support **per-template light + dark palettes** in live storefront SSR and preview. Keep scope to **tokens only** (colors/typography/layout/radius), with **no new font loading** (stick to Geist), and keep the deprecated theme API route compatible.

**Steps**

### Phase 1 — Theme model support for light + dark palettes (foundation)
1. Update theme types to allow a dark palette.
   - Add an optional dark palette field to `ThemeSettings` (recommended: `colorsDark?: ThemeColors`).
   - Keep backward compatibility so existing stores without a dark palette continue to work.
   - *Depends on: none.*
2. Update canonical Zod validation to accept the new optional field.
   - Extend `themeSettingsSchema` in validation to allow `colorsDark` (same shape as `colors`).
   - Add the 2 new template IDs to the `templateId` enum.
   - *Depends on: step 1.*
3. Update default/merge logic so configs preserve the new field.
   - Update `mergeWithDefaults()` to merge/preserve `colorsDark` when present (do not drop it during merges).
   - *Depends on: step 1.*

### Phase 2 — Make live storefront + preview honor dark palettes
4. Update server-side theme CSS generation to emit light + dark blocks.
   - In `generateThemeStyleTag(theme)`, generate:
     - a light block targeting `:root`
     - a dark block targeting `:root.dark` (or equivalent), using `theme.colorsDark ?? theme.colors`.
   - Ensure all derived vars (`*-foreground`, `card`, `popover`, etc.) are generated for both palettes.
   - Preserve existing font-size scoping to `[data-storefront-root]`.
   - *Depends on: Phase 1.*
5. Update preview bridge to stop overriding dark-mode via inline color vars.
   - Change preview theming to inject a single style tag that contains both `:root` and `:root.dark` blocks.
   - Ensure any previously-set inline color properties are removed/avoided so the `.dark` class can actually switch palettes.
   - Keep inline updates for non-color values that don’t conflict with mode switching (font stacks, radius, `[data-storefront-root]` font-size).
   - *Depends on: step 4.*

### Phase 3 — Add the 2 new templates (derived from external repos)
6. Choose new template IDs and add them to all required ID registries.
   - Recommended IDs: `dapper-divine` and `aura-style` (or keep repo-aligned IDs if you prefer; just be consistent everywhere).
   - Add them to:
     - Type unions (`ThemeTemplateId`)
     - Zod enum (`themeSettingsSchema.templateId`)
     - `themeTemplates` registry
     - `TEMPLATE_STATS` (optional but improves marketplace UI)
     - Deprecated theme API enum (`/api/stores/[id]/theme`) so it remains compatible
   - *Depends on: Phase 1.*
7. Convert external theme HSL tokens into hex palettes (light + dark).
   - Dapper Divine (from repo `src/index.css`):
     - Light HSL source: background `40 20% 98%`, foreground `20 10% 10%`, primary `20 10% 12%`, secondary `38 30% 92%`, muted `35 15% 90%`, accent `32 45% 65%`.
     - Dark HSL source: background `20 10% 8%`, foreground `40 20% 95%`, primary `40 20% 95%`, secondary `20 8% 18%`, muted `20 8% 20%`, accent `32 45% 55%`.
   - Aura Style (from repo `src/index.css`):
     - Light HSL source: background `0 0% 98%`, foreground `0 0% 10%`, primary `0 0% 10%`, secondary/muted `0 0% 96%`, accent `14 85% 62%`.
     - Dark HSL source: background `0 0% 10%`, foreground `0 0% 98%`, primary `0 0% 98%`, secondary/muted `0 0% 15%`, accent `14 85% 62%`.
   - Convert those HSL triplets to hex (offline script or converter) and use the hex values in StormCom templates.
   - *Depends on: none (can be done in parallel with Phase 1).*
8. Implement the 2 new `ThemeTemplate` entries.
   - Add `ThemeTemplate` objects in `theme-templates.ts` with:
     - `industry`: recommend `luxury` for Dapper Divine, `general` or `fashion` for Aura
     - `theme.colors` (light) and `theme.colorsDark` (dark)
     - `theme.typography`: keep `fontFamily: 'geist'` and optionally `headingFontFamily: 'geist'` since we’re not loading new fonts
     - `layout`: likely `boxed` for Dapper Divine (editorial/luxury), `full-width` or `centered` for Aura (minimal)
     - `borderRadius`: `sm` for Dapper Divine (matches `0.25rem`), `none` for Aura (matches `0rem`)
   - Add both new IDs to `V2_TEMPLATE_IDS` so they appear under “Modern Themes”.
   - *Depends on: step 6 and hex palettes from step 7.*

### Phase 4 — Keep APIs and UIs consistent
9. Update the deprecated theme API enum so template selection doesn’t reject new IDs.
   - Update `themeSchema.templateId` enum to include all current template IDs (legacy + v2 + v3 + these 2 new ones).
   - *Depends on: step 6.*
10. Confirm editor flows preserve the new field.
   - Validate that template install in:
     - `ThemeSelector` (simple editor)
     - `ThemeMarketplacePanel` (visual editor)
     continues to preserve `customCSS` while allowing `colorsDark` to be applied from templates.
   - If any code reassigns `theme` without spreading existing fields, adjust it so `colorsDark` is not accidentally dropped.
   - *Depends on: Phase 3.*

**Relevant files**
- `src/lib/storefront/types.ts` — extend `ThemeSettings` (add `colorsDark?: ThemeColors`); add 2 new `ThemeTemplateId` values.
- `src/lib/storefront/validation.ts` — update `themeSettingsSchema` to accept `colorsDark`; add template IDs to the enum.
- `src/lib/storefront/defaults.ts` — ensure `mergeWithDefaults()` preserves/merges `colorsDark`.
- `src/lib/storefront/theme-css.ts` — emit both light (`:root`) and dark (`:root.dark`) CSS variable blocks.
- `src/components/storefront/preview-bridge.tsx` — apply theme via a style tag with both palettes; avoid inline color overrides that block dark switching.
- `src/lib/storefront/theme-templates.ts` — add the 2 new `ThemeTemplate` definitions; register in `themeTemplates`; add IDs to `V2_TEMPLATE_IDS`.
- `src/lib/storefront/theme-catalog.ts` — optionally add `TEMPLATE_STATS` entries for the new template IDs.
- `src/app/api/stores/[id]/theme/route.ts` — expand `themeSchema.templateId` enum to include new IDs (and ideally all current IDs).

**Verification**
1. Type + schema safety: run `npm run type-check` and ensure there are no TS errors related to the new `colorsDark` field.
2. Build + lint: run `npm run lint` and `npm run build`.
3. Live storefront validation:
   - Pick a store → select each new theme in the appearance editor → open `/store/[slug]` and nested pages (e.g. `/products`) to confirm the palette applies everywhere.
   - Switch system theme to dark (or force `.dark` on `<html>` via devtools) and confirm the dark palette applies (and is not overridden by global `.dark` defaults).
4. Preview iframe parity:
   - Open the visual editor and confirm the iframe preview switches palettes when `.dark` is active.

**Decisions**
- New templates are **Modern** (added to `V2_TEMPLATE_IDS`).
- Dark mode is supported via **explicit light + dark palettes** per theme (`colors` + `colorsDark`).
- Fonts: do **not** load new fonts; use **Geist** for body + headings.
- Theme scope is **tokens only** (no hero/card preset application changes).
- Deprecated `/api/stores/[id]/theme` route stays compatible by expanding its template enum.

**Further Considerations**
1. If you later want themes to feel more “complete,” wire `ThemeTemplate.defaultHero` and `defaultProductCard` into config-application and storefront runtime (currently product card variants aren’t rendered differently).
2. Consider a small “edit palette: Light/Dark” toggle in `ThemeSettingsPanel` if store owners should customize dark palettes beyond selecting templates.
