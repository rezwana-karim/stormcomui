# CRITICAL FIX STATE - Read Before Continuing

## What Was Fixed (Root Cause)
react-resizable-panels v4.6.2 treats NUMERIC defaultSize/minSize/maxSize as PIXELS, not percentages.
`defaultSize={35}` was interpreted as 35px instead of 35%.
Fix: Use string values like `"30%"`, `"280px"`, `"50%"`.

## Files Already Modified

### editor-layout.tsx (JUST MODIFIED)
- Changed panel sizes from numeric (pixels) to string percentages
- Added responsive mobile layout with overlay sidebar drawer
- Added `useIsMobile(768)` hook for breakpoint detection
- Added `sidebarOpen` state + toggle
- Mobile: full-width preview with overlay sidebar drawer (85vw max-w-sm)
- Desktop: ResizablePanel with defaultSize="30%", minSize="280px", maxSize="50%"
- Panel IDs: "editor-sidebar" and "editor-preview"
- EditorToolbar now receives `onToggleSidebar` and `sidebarOpen` props (NOT YET TYPED)
- LINT FIX NEEDED: `h-[100dvh]` → `h-dvh` on TWO lines (88 and 129)
- UNUSED IMPORTS: `cn` and `PanelLeft` may need removal

### editor-toolbar.tsx (NEEDS UPDATE)
Current interface:
```tsx
interface EditorToolbarProps {
  storeName: string;
  storeId: string;
}
```
MUST add:
```tsx
interface EditorToolbarProps {
  storeName: string;
  storeId: string;
  onToggleSidebar?: () => void;
  sidebarOpen?: boolean;
}
```
And add sidebar toggle button + responsive styling.

Current imports include: Button, Badge, Separator, useAppearanceEditor, Undo2, Redo2, Save, ArrowLeft, Eye, EyeOff, Check, Loader2, Link, toast

### Previous session fixes (already committed):
- appearance-editor-context.tsx: useLayoutEffect for store init
- editor-sidebar.tsx: sectionOrder ?? DEFAULT_SECTION_ORDER fallback
- appearance-editor-store.ts: DEFAULT_SECTION_ORDER initial state
- src/proxy.ts: X-Frame-Options SAMEORIGIN for /store/ routes
- hero-section.tsx: Replaced <style jsx> with <style>

## What Needs To Be Done Right Now
1. Fix lint: `h-[100dvh]` → `h-dvh` in editor-layout.tsx (TWO occurrences)
2. Remove unused imports from editor-layout.tsx (`cn`, `PanelLeft`)
3. Update editor-toolbar.tsx: add props, sidebar toggle button, responsive classes
4. Run `npm run type-check`
5. Run `npm run lint`
6. Test in browser at http://localhost:3000/dashboard/stores/cml9m6ylo000efme02f3mor1c/appearance/editor
7. Run `npm run build`

## Dev server running on port 3000
## Browser has Playwright session open at the editor URL
## Test credentials: owner@example.com / Test123!@#
## Store ID: cml9m6ylo000efme02f3mor1c, slug: demo-store
