# Plan Extensions: Findings from Live Shopify Exploration

This file contains refinements and concrete implementation tasks added to the original plan after automated exploration of the Shopify Theme Editor (Add Section modal, Theme Settings, Hero block, Media flows, Sidekick, App Embeds).

Summary of additional observations

- Block-level editing: Sections contain Blocks (Heading, Button, Image, etc.). Blocks can be added, hidden, removed, reordered, and have per-block settings.
- Add Section / Add Block modal: searchable modal with categories (Banners, Collections, Products, Layouts, Forms), preview thumbnails, an "Apps" tab for embed-provided blocks, and a "Generate" action for AI-assisted templates.
- Media flows: Media picker supports Upload, Select-from-device, and "Explore a library of free images". Sections support multiple media (Media 1, Media 2) and mobile-specific media with options like "Stack media" and "Show different media on mobile".
- Dynamic sources: Link fields include "Connect dynamic source" to bind products/collections/pages rather than raw URLs.
- Rich per-block layout controls: direction, alignment, width, height comboboxes, gap/padding sliders, overlay color & style (solid/gradient) and blurred reflection toggles.
- Theme settings surface: Robust list of categories (Logo, Colors, Typography, Page layout, Animations, Badges, Buttons, Cart, Drawers, Icons, Inputs, Popovers, Prices, Product cards, Search, Swatches, Variant pickers, Checkout, Custom CSS, Theme style presets).
- Sidekick & AI: Inspector highlighting + Sidekick assistant offering "Ask for changes" and new conversation features.
- App Embeds: App embed discovery and install actions; App Embeds can surface sections/blocks.

Actionable additions to the plan

1) Data model & schema updates
- Add `blocks: Block[]` inside each `Section` in `StorefrontConfig`.
- Block: { id, type, settings, hidden? }
- Update Zod validation in `src/app/api/stores/[id]/storefront/route.ts` to validate nested blocks and enforce per-block limits.

2) UI components to build
- `AddSectionModal.tsx` (searchable templates grid, preview thumbnails, "Generate", Apps tab)
- `BlockList.tsx` (nested sortable list for blocks with per-block actions: hide, remove, duplicate)
- `MediaPicker.tsx` (upload, select, free images; mobile-specific picker UI)
- `DynamicSourceSelect.tsx` (search & bind products/collections/pages)
- `ThemeStylePicker.tsx` (preview + apply style presets)

3) PostMessage protocol enhancements
- Editor -> Preview: { type: 'UPDATE_CONFIG', config }
- Editor -> Preview: { type: 'HIGHLIGHT_BLOCK', sectionId, blockId }
- Preview -> Editor: { type: 'SELECT_BLOCK', sectionId, blockId }

4) Backend endpoints (new)
- `GET /api/stores/{id}/section-templates` — list templates with thumbnails and category metadata
- `POST /api/stores/{id}/image-upload` — multipart upload (returns media meta)
- `GET /api/stores/{id}/search-entities?q=` — server-side product/collection/page search for dynamic sources
- `POST /api/stores/{id}/generate-section` — experimental LLM endpoint (Phase 2)

5) Priority & timeline adjustments
- P0: Keep split-pane + zustand store + basic section drag-and-drop, add `blocks` schema and `Add Block` modal skeleton
- P1: MediaPicker, DynamicSourceSelect, autosave, inspector block selection, undo/redo
- P2: Theme style presets, App Embeds integration, AI/Generate templates

6) Migration guidance
- Provide compatibility mapping in `parseStorefrontConfig` to migrate old configs without `blocks` to new schema with `blocks: []`
- Add a migration script (optional) to migrate production configs during rollout

7) UX parity notes (shopify->stormcom):
- Provide inline block previews and thumbnails in the AddSection modal
- Allow per-block mobile overrides
- Expose "Connect dynamic source" in link pickers for safe linking
- Surface "Explore free images" as an optional integration (Unsplash or curated library)

References / Evidence

- Live snapshots and automation logs captured during exploration (Shopify Add Section modal, Theme settings, Hero block settings, Media picker flows). Files and snapshots live in the project workspace under `docs/shopify-theme-editor-ui-ux/` and Playwright session artifacts.

---

Notes

This extended plan file is intentionally focused on the Shopify-specific features we observed that require additional implementation work beyond the original P0-P2 plan. These additions are practical (data model changes, API contract updates, new small components) and should be implemented in the order recommended above to minimize risk and maximize early value.
