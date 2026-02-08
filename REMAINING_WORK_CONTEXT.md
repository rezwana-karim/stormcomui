# Remaining Work Context - Feb 8, 2026

## IMMEDIATE FIX NEEDED: X-Frame-Options DENY blocking preview iframe

### Files to modify:
1. **src/proxy.ts** (line 235) - `response.headers.set("X-Frame-Options", "DENY")` 
   - Change to: check if URL starts with "/store/" -> use SAMEORIGIN, else DENY
2. **src/lib/security.ts** (line 14) - `'X-Frame-Options': 'DENY'`
   - Same conditional logic
3. **vercel.json** (lines 21-22) - Global DENY header
   - Add path-specific override for /store/* routes

### Already Fixed Files (this session):
1. `src/components/dashboard/storefront/editor/appearance-editor-context.tsx`
   - Changed useEffect init to useRef synchronous init
   - Added useRef import
2. `src/components/dashboard/storefront/editor/editor-sidebar.tsx`
   - Added `import { DEFAULT_SECTION_ORDER } from '@/lib/storefront/defaults'`
   - Added `const sectionOrder = config.sectionOrder ?? DEFAULT_SECTION_ORDER`
   - Changed all `config.sectionOrder` references to `sectionOrder`
3. `src/lib/stores/appearance-editor-store.ts`
   - Added `import { DEFAULT_SECTION_ORDER } from '@/lib/storefront/defaults'`
   - Changed initial state from `config: {} as StorefrontConfig` to `config: { sectionOrder: DEFAULT_SECTION_ORDER } as StorefrontConfig`

### Still Need Testing After X-Frame Fix:
- DnD section reordering
- Section editing drill-down
- Theme settings (color picker, typography, layout, custom CSS)
- Undo/Redo
- Save persistence
- Keyboard shortcuts
- Inspector mode
- Viewport switching effect on iframe
- PostMessage bridge communication
- Autosave functionality

### Key References:
- Store ID: cml9m6ylo000efme02f3mor1c
- Store slug: demo-store
- Plan file: .github/prompts/plan-comprehensive-shopify-theme-editor.prompt.md
- Shopify UI docs: docs/shopify-theme-editor-ui-ux/
- Preview pane file: src/components/dashboard/storefront/editor/preview-pane.tsx
- Preview bridge: src/components/storefront/preview-bridge.tsx
- Store layout with bridge loader: src/app/store/[slug]/layout.tsx
