# Browser Automation Test Findings - Feb 8, 2026

## FIXED ISSUES

### 1. EditorSidebar Crash: "Cannot read properties of undefined (reading 'map')"
- **Root Cause**: Zustand store initialized with `config: {} as StorefrontConfig` — no sectionOrder property
- **The `useEffect` in Provider ran AFTER first render**, so EditorSidebar tried `config.sectionOrder.map()` on undefined
- **Fix Applied** (3 files):
  1. `src/components/dashboard/storefront/editor/appearance-editor-context.tsx` — Changed from `useEffect` to `useRef`-based synchronous initialization
  2. `src/components/dashboard/storefront/editor/editor-sidebar.tsx` — Added `config.sectionOrder ?? DEFAULT_SECTION_ORDER` fallback + imported DEFAULT_SECTION_ORDER
  3. `src/lib/stores/appearance-editor-store.ts` — Changed initial config from `{}` to `{ sectionOrder: DEFAULT_SECTION_ORDER }`
- **Status**: ✅ FIXED - type-check passes, editor loads correctly

## REMAINING CRITICAL BUGS

### 2. Preview Iframe Blocked by X-Frame-Options: DENY
- **Error**: `Refused to display 'http://localhost:3000/...' in a frame because it set 'X-Frame-Options' to 'deny'.`
- **Sources of DENY header**:
  - `src/proxy.ts` line 235: `response.headers.set("X-Frame-Options", "DENY");`
  - `src/lib/security.ts` line 14: `'X-Frame-Options': 'DENY'`
  - `vercel.json` line 21-22: `{ "key": "X-Frame-Options", "value": "DENY" }`
- **Fix Needed**: For `/store/*` routes, change to `SAMEORIGIN` to allow iframe embedding from the same domain
- **Implementation Plan**: 
  - In `proxy.ts`: Check if request URL starts with `/store/` — if so, set `SAMEORIGIN` instead of `DENY`
  - In `vercel.json`: Use path-specific headers or remove the global DENY
  - In `security.ts`: Make the header configurable per route
- **Status**: ❌ NOT FIXED YET

### 3. PostMessage Warnings
- `Failed to execute 'postMessage' on 'DOMWindow'` — because iframe content isn't loaded (due to X-Frame-Options)
- **Fix**: Will resolve automatically once X-Frame-Options is fixed
- **Status**: ❌ Blocked by #2

### 4. WebSocket Errors in Console
- `WebSocket connection to 'ws://localhost:3000/...' failed` — HMR websocket for the iframe
- **Status**: Benign, expected in development environment

## TESTING RESULTS

### Pages Tested ✅
1. **Login** (`/login`) — Password tab works, Email Link tab present
2. **Dashboard** (`/dashboard`) — Shows Demo Store, analytics (Revenue BDT 8,150.07, 21 Orders, 16 Customers, 16 Products)
3. **All Stores** (`/dashboard/stores`) — Shows Demo Store with storeId `cml9m6ylo000efme02f3mor1c`
4. **Appearance** (`/dashboard/stores/cml9m6ylo000efme02f3mor1c/appearance`) — Theme/Hero/Sections/Banners/Trust/Social/Newsletter/Footer tabs, Visual Editor button
5. **Visual Editor** (`/dashboard/stores/cml9m6ylo000efme02f3mor1c/appearance/editor`) — Loads after fix, shows:
   - Toolbar: Exit, store name, save status, undo/redo, inspector, save button
   - Sidebar: 8 sections with DnD handles and toggles, Sections/Theme view toggle
   - Theme panel: Color Schemes section visible
   - Preview pane: Desktop/Tablet/Mobile viewport switcher — but iframe BLANK due to X-Frame-Options

### Visual Editor Features Observed
- ✅ Sections list with all 8 sections (Hero, Trust Badges, Categories, Featured Products, Testimonials, Brands, Newsletter, Discount Banners)
- ✅ DnD drag handles on each section
- ✅ Toggle switches for section visibility
- ✅ Sections/Theme view toggle buttons
- ✅ Theme panel with Color Schemes
- ✅ Toolbar with Exit, Undo/Redo, Inspector, Save
- ✅ Viewport switcher (Desktop/Tablet/Mobile)
- ✅ Error boundary catches errors gracefully
- ❌ Preview iframe is BLANK (X-Frame-Options DENY)
- ❌ PostMessage bridge can't communicate (iframe not loaded)
- ⚠️ DnD reordering: Not tested yet (iframe preview not visible)
- ⚠️ Section editing drill-down: Not tested yet
- ⚠️ Theme settings (color picker, typography, layout): Not fully tested
- ⚠️ Undo/Redo: Not tested yet
- ⚠️ Save functionality: Not tested yet
- ⚠️ Keyboard shortcuts (Ctrl+S, Ctrl+Z, Ctrl+Shift+Z): Not tested yet

## NOTES
- Auth session is lost on `page.goto()` full navigation — must use client-side Next.js link clicks to maintain session
- Store ID: `cml9m6ylo000efme02f3mor1c`, Slug: `demo-store`
- Dev server running on `http://localhost:3000/`
