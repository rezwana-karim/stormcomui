# Plan: Integrate Aura & Dapper Storefront Templates

Add two pre-built fashion storefront templates (Aura Minimalist for women's fashion, Dapper Refined for men's fashion) to the existing template gallery system by converting Vite/React designs to Next.js 16 StorefrontConfig objects and building 3 new UI components.

## Steps

1. **Create template configuration objects** in [src/lib/templates/templates.ts](src/lib/templates/templates.ts) - Extract color schemes, typography, and section layouts from `aura-style-co-main/` and `dapper-divine-design-main/` folders, convert to TypeScript `StoreTemplate` objects with full `storefrontConfig` JSON matching [existing template patterns](src/lib/templates/templates.ts#L20-L150)

2. **Build category image grid component** at `src/components/storefront/category-grid.tsx` - 3-column responsive grid with 3/4 aspect ratio cards, gradient overlays (`bg-gradient-to-t from-black/80`), and hover animations (image scale, gap increase) to support Dapper Divine's category showcase pattern

3. **Add minimal product card variant** to [src/components/storefront/product-grid.tsx](src/components/storefront/product-grid.tsx) - Create `cardStyle: "minimal"` option with subtle borders instead of shadows, clean spacing, and hover underline effects matching Aura's aesthetic

4. **Enhance split hero component** in [src/components/storefront/hero-section.tsx](src/components/storefront/hero-section.tsx) - Add `layout: "split-left"` support for 2-column text+image grid with responsive stacking for Dapper Divine's refined hero pattern

5. **Create database seed script** at `prisma/seeds/storefront-templates.ts` - Insert both template configs into `StoreTemplate` table under `womens-fashion` and `mens-fashion` subcategories, include sample products/categories JSON, and preview image URLs in `/public/images/templates/`

6. **Test template application flow** using `#mcp_next-devtools_browser_eval` - Navigate to [/dashboard/website/templates](src/app/dashboard/website/templates/page.tsx), preview both templates with `?preview=aura-minimalist&colorScheme=black-white`, apply to test store, verify config persists to `Store.storefrontConfig`, then view public storefront at `/store/[slug]` to confirm rendering

## Further Considerations

1. **Template preview images** - Extract screenshots from running the Vite templates locally to use as gallery thumbnails

2. **Sample product data strategy** - Keep existing store products when applying template (recommended for live stores)

3. **Color scheme variations** - Both templates support 2-3 color schemes (e.g., Aura: Classic B&W, Navy Gold; Dapper: Charcoal Cream, Navy Cream) - create all variants
