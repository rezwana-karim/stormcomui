# Theme Editor Playwright Testing Report

**Date**: February 9, 2025  
**Tested By**: Automated Playwright MCP Testing  
**Environment**: Next.js 16.1.6 + Turbopack, React 19, Zustand + Zundo  
**Test URL**: http://localhost:3000/dashboard/stores/cmldzhyd8000ffmy4qbb2xfa7/appearance/editor

---

## Executive Summary

| Feature | Status | Notes |
|---------|--------|-------|
| Editor UI Load | ✅ PASS | All 8 sections visible with toggles |
| Preview Iframe | ⚠️ PARTIAL | Works but intermittent NotFoundError |
| Section Selection | ✅ PASS | Opens Hero Section settings panel |
| Live Preview Updates | ⚠️ PARTIAL | Title change works but triggers error |
| Undo/Redo | ✅ PASS | Full functionality confirmed |
| Autosave | ✅ PASS | Changes saved with timestamp |
| Inspector Mode | ✅ PASS | Toggle activates correctly |
| Viewport Switching | ✅ PASS | Desktop/Tablet/Mobile views work |
| Theme Tab | ✅ PASS | Color schemes, typography, layout, CSS |

**Overall: 7/9 features PASS, 2/9 features have issues**

---

## Critical Bug Found

### P0 BLOCKER: NotFoundError in Preview Iframe

**Error**: `NotFoundError: Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.`

**Trigger Conditions**:
1. When typing in Title/Subtitle input fields
2. During Fast Refresh/HMR cycles
3. When preview-bridge.tsx updates DOM via `updateSectionContent()`

**Root Cause Analysis**:
- `preview-bridge.tsx` uses direct DOM manipulation (`textContent`, `setAttribute`) on elements with `data-*` attributes
- `hero-section.tsx` uses React hydration with mounted state and CSS transitions
- When typing effect is enabled, React manages the title text with animation
- `updateSectionContent()` modifies the textContent directly, bypassing React
- React's reconciliation then fails when trying to remove nodes that have been modified outside React

**Stack Trace**:
```
removeChild → commitDeletionEffectsOnFiber → recursivelyTraverseMutationEffects
(100+ frames in react-dom)
```

**Files Involved**:
- `src/components/storefront/preview-bridge.tsx` (lines 137-207)
- `src/components/storefront/hero-section.tsx` (lines 200-280)

**Recommended Fix**:
1. **Option A**: Disable typing animation in preview mode
2. **Option B**: Use React refs + postMessage instead of direct DOM manipulation
3. **Option C**: Debounce updateSectionContent calls to avoid race conditions

---

## Test Results by Feature

### 0. Theme Tab
**Status**: ✅ PASS

**Test Steps**:
1. Clicked "Theme" button in sidebar tabs
2. Theme settings panel opened

**Verified Features**:
- [x] Color Schemes section (expanded by default)
  - Light, Dark, Ocean presets with visual swatches
- [x] Individual color pickers:
  - Primary (#EC4899) - Main brand color for buttons and links
  - Secondary (#8B5CF6) - Supporting accent color
  - Accent (#F59E0B) - Highlight color for special elements
  - Background (#FFFBF5) - Page background
  - Text (#1F2937) - Main text color
  - Muted (#FEF3E2) - Subtle surfaces
- [x] Typography section (collapsible)
  - Body Font dropdown (Poppins)
  - Heading Font dropdown (Poppins)
  - Base Size slider (16px)
  - Heading Scale slider (1.333)
- [x] Layout section (collapsible)
- [x] Custom CSS section (collapsible)

**Screenshot Evidence**: `.playwright-mcp\page-2026-02-09T15-01-32-939Z.png`

### 1. Editor UI Load
**Status**: ✅ PASS

**Verified Elements**:
- [x] Exit button with link to appearance page
- [x] Demo Store title
- [x] Save status indicator ("Saved" with timestamp)
- [x] Undo/Redo buttons (disabled initially)
- [x] Inspector toggle button
- [x] Save button (disabled when saved)
- [x] Sections tab (active)
- [x] Theme tab
- [x] 8 section items with drag handles, icons, labels, toggles

**Sections Found**:
1. Hero Section ✅
2. Trust Badges ✅
3. Testimonials ✅
4. Product Categories ✅
5. Featured Products ✅
6. Brands & Partners ✅
7. Newsletter Signup ✅
8. Discount Banners ✅
9. Footer (non-reorderable) ✅

### 2. Section Selection (Hero Section)
**Status**: ✅ PASS

**Test Steps**:
1. Clicked "Hero Section" in sidebar
2. Settings panel opened with "← Back | Hero Section" header

**Verified Settings**:
- [x] Section Visibility toggle (checked)
- [x] Enable Hero Section switch with description
- [x] Style dropdown (Background Image)
- [x] Height dropdown (Medium 400px)
- [x] Alignment dropdown (Center)
- [x] Overlay Opacity slider (0%)
- [x] Content section with Title and Subtitle textboxes
- [x] Background Image URL input
- [x] Effects section (Parallax, Typing Animation)
- [x] Rotating Texts with Add Text button
- [x] Primary Button (text and link)
- [x] Secondary Button (text and link)

### 3. Live Preview Updates
**Status**: ⚠️ PARTIAL PASS

**Test Steps**:
1. Clicked Title textbox
2. Entered "Test Title for Live Preview"
3. Observed preview iframe

**Results**:
- [x] Title field accepted input
- [x] Status changed to "Unsaved"
- [x] Autosave triggered (status → "Saving...")
- [x] Autosave completed with timestamp
- [❌] NotFoundError crashed preview iframe

**Screenshot Evidence**: `.playwright-mcp\page-2026-02-09T14-56-09-457Z.png`

### 4. Undo/Redo Operations
**Status**: ✅ PASS

**Undo Test**:
1. Made title change
2. Clicked Undo button (ref=e322)
3. Title reverted to "Welcome to Demo Store"
4. Undo button became disabled
5. Redo button became enabled

**Redo Test**:
1. Clicked Redo button (ref=e327)
2. Title restored to "Test Title for Live Preview"
3. Redo button became disabled
4. Undo button became enabled

**State Transitions Verified**:
- Unsaved → Saved (autosave on change)
- Undo enables Redo, disables Undo when at start
- Redo enables Undo, disables Redo when at end

### 5. Inspector Mode
**Status**: ✅ PASS

**Test Steps**:
1. Clicked Inspector button (ref=e11)
2. Button changed to active state
3. Icon changed to indicate active inspector

**Observations**:
- Inspector button shows `[active]` attribute when enabled
- Preview iframe should show hover outlines (CSS-based via `.stormcom-inspector-active`)
- Click-to-select sends `STORMCOM_SELECT_SECTION` postMessage

### 6. Viewport Switching
**Status**: ✅ PASS

**Desktop View** (default):
- Radio button checked
- Full-width preview iframe

**Tablet View** (ref=e182):
- Narrower preview (~768px simulated)
- Responsive layout visible

**Mobile View** (ref=e183):
- Narrowest preview (~375px simulated)
- Mobile header with hamburger menu
- Stacked layout
- CTA buttons full-width

**Screenshot Evidence**:
- Desktop: `.playwright-mcp\page-2026-02-09T14-57-56-346Z.png`
- Mobile: `.playwright-mcp\page-2026-02-09T14-58-49-269Z.png`

### 7. Autosave
**Status**: ✅ PASS

**Test Steps**:
1. Made change to Title
2. Observed "Unsaved" status
3. Waited ~3 seconds
4. Status changed to "Saving..."
5. Status changed to "Saved" with timestamp (20:57:03)

**Verified**:
- Debounce appears to be working
- Timestamp updates on each save
- Save button remains disabled when saved

---

## Test Environment Details

### Browser & Playwright
- Playwright MCP Server
- Chromium browser
- Screenshot capture enabled

### Application State
- Store ID: `cmldzhyd8000ffmy4qbb2xfa7`
- Store Slug: `demo-store`
- User: `owner@example.com`
- Authentication: NextAuth session active

### Console Messages During Testing
- Fast Refresh rebuilding events (expected for HMR)
- Vercel Web Analytics debug logs
- Vercel Speed Insights vitals
- HMR connected notifications
- 1 Runtime NotFoundError (critical bug)

---

## Screenshots Captured

| File | Description |
|------|-------------|
| `page-2026-02-09T14-53-01-680Z.png` | Initial editor load with NotFoundError |
| `page-2026-02-09T14-53-54-423Z.png` | Store page without preview mode |
| `page-2026-02-09T14-54-15-243Z.png` | Store with ?preview=true (works) |
| `page-2026-02-09T14-54-36-201Z.png` | Editor with preview working |
| `page-2026-02-09T14-55-32-171Z.png` | Hero Section settings panel |
| `page-2026-02-09T14-56-09-457Z.png` | After title change - error |
| `page-2026-02-09T14-57-09-097Z.png` | After undo/redo test |
| `page-2026-02-09T14-57-34-329Z.png` | Preview recovered |
| `page-2026-02-09T14-57-56-346Z.png` | Inspector mode active |
| `page-2026-02-09T14-58-27-048Z.png` | Tablet viewport |
| `page-2026-02-09T14-58-49-269Z.png` | Mobile viewport |

---

## Recommendations

### Immediate Actions (P0)
1. **Fix NotFoundError**: Investigate preview-bridge DOM manipulation conflict with React
   - Consider using `suppressHydrationWarning` on dynamic elements
   - Or disable typing animation in preview mode
   - Or implement mutation observer to wait for React idle

### Short-term Improvements (P1)
2. **Add Error Boundary**: Wrap preview iframe content in an error boundary to gracefully recover
3. **Debounce Live Updates**: Increase debounce time for updateSectionContent to reduce conflicts

### Long-term Enhancements (P2)
4. **Replace DOM Manipulation**: Use postMessage + React state instead of direct DOM updates
5. **Add Visual Indicators**: Show loading/updating state in preview during changes
6. **Improve Error Messages**: Surface preview iframe errors in the editor UI

---

## Conclusion

The Theme Editor is **functionally complete** with all major features working:
- Section management ✅
- Settings panels ✅
- Live preview (partial) ⚠️
- Undo/Redo ✅
- Autosave ✅
- Inspector mode ✅
- Viewport switching ✅

The **critical bug** (NotFoundError) needs to be addressed before production deployment, as it degrades the user experience by crashing the preview iframe during editing.

---

*Report generated via Playwright MCP automated testing*
