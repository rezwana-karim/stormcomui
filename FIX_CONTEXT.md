# Fix Context - Resizable Panels + Responsive Editor

## Root Cause (CONFIRMED)
react-resizable-panels v4.6.2 treats NUMERIC defaultSize/minSize/maxSize as PIXELS.
String values like "35%" are needed for percentages.
Old code had `defaultSize={35}` = 35px instead of 35%.

## Files Modified This Session

### 1. editor-layout.tsx (JUST MODIFIED - needs lint fix)
- Changed panel sizes from numeric to string percentages
- Added responsive mobile layout with overlay sidebar
- Added `useIsMobile` hook
- Added sidebar toggle via `sidebarOpen` state
- EditorToolbar now receives `onToggleSidebar` and `sidebarOpen` props
- Lint: Change `h-[100dvh]` to `h-dvh` on lines 88 and 129

### 2. editor-toolbar.tsx (NEEDS MODIFICATION)
- Must add `onToggleSidebar?: () => void` and `sidebarOpen?: boolean` props
- Add a sidebar toggle button (PanelLeft icon) on mobile/when sidebar is closed
- Make toolbar responsive: hide text labels on small screens

### 3. Previous session fixes (already done):
- appearance-editor-context.tsx: useLayoutEffect for store init
- editor-sidebar.tsx: sectionOrder fallback
- appearance-editor-store.ts: DEFAULT_SECTION_ORDER initial state
- src/proxy.ts: X-Frame-Options SAMEORIGIN for /store/ routes
- hero-section.tsx: Replaced <style jsx> with <style>

## Remaining Steps
1. Fix lint warnings: `h-[100dvh]` → `h-dvh` in editor-layout.tsx
2. Update editor-toolbar.tsx to accept onToggleSidebar/sidebarOpen props + responsive
3. Run type-check
4. Run lint
5. Test in browser
6. Run build
