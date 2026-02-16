# Shopify Theme Editor vs StormCom Appearance Editor — Comprehensive UI/UX Review

> **Date**: February 2026  
> **Reviewer**: AI Agent (Playwright-automated live review)  
> **Shopify Store**: Snow Wear (Horizon theme v3.3.0)  
> **StormCom Version**: Next.js 16.0.3 + React 19 + shadcn-ui  
> **Methodology**: Live browser automation of Shopify admin, cross-referenced with StormCom codebase

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Overall Architecture Comparison](#overall-architecture-comparison)
3. [Detailed Feature Analysis](#detailed-feature-analysis)
   - [3.1 Layout & Navigation](#31-layout--navigation)
   - [3.2 Live Preview System](#32-live-preview-system)
   - [3.3 Section Management](#33-section-management)
   - [3.4 Theme & Color System](#34-theme--color-system)
   - [3.5 Typography System](#35-typography-system)
   - [3.6 Template/Page Management](#36-templatepage-management)
   - [3.7 Undo/Redo & Save Workflow](#37-undoredo--save-workflow)
   - [3.8 Keyboard Shortcuts](#38-keyboard-shortcuts)
   - [3.9 Inspector Mode](#39-inspector-mode)
   - [3.10 AI Features](#310-ai-features)
   - [3.11 App Embeds & Extensibility](#311-app-embeds--extensibility)
   - [3.12 Theme Marketplace](#312-theme-marketplace)
4. [Accessibility Audit](#accessibility-audit)
5. [Performance Patterns](#performance-patterns)
6. [Gap Analysis Matrix](#gap-analysis-matrix)
7. [Priority Implementation Roadmap](#priority-implementation-roadmap)
8. [Technical Recommendations](#technical-recommendations)
9. [Component Architecture Proposals](#component-architecture-proposals)

---

## Executive Summary

Shopify's Online Store Theme Editor (Horizon 3.3.0) represents the gold standard for visual storefront customization. After a comprehensive live walkthrough via browser automation, **34 distinct UI/UX patterns** were identified that StormCom can adopt. The most critical gaps are:

| Priority | Gap | Impact | Effort |
|----------|-----|--------|--------|
| 🔴 P0 | No live preview | Users can't see changes in real-time | High |
| 🔴 P0 | No drag-and-drop section reordering | Section ordering is rigid | Medium |
| 🟠 P1 | No undo/redo | Users fear making mistakes | Medium |
| 🟠 P1 | No viewport switching (mobile/desktop/fullscreen) | Can't test responsive layouts | Medium |
| 🟡 P2 | No color scheme system | Only basic hex inputs | Medium |
| 🟡 P2 | No typography preset system | Limited font customization | Medium |
| 🟢 P3 | No keyboard shortcuts | Power users lose efficiency | Low |
| 🟢 P3 | No inspector mode (click-to-edit) | Requires manual navigation | Medium |

**StormCom already has**: @dnd-kit (drag-and-drop), zustand + zundo (state/undo-redo), and a well-structured tabbed editor. The foundation is solid; the focus should be on adopting Shopify's proven interaction patterns.

---

## Overall Architecture Comparison

### Shopify Theme Editor Architecture
```
┌─────────────────────────────────────────────────────────┐
│  Top Toolbar                                            │
│  [Exit] [Theme:Horizon] [Live] [···]                    │
│  [🏠 Page Selector ▼] [Sidekick] [Inspector] [📱🖥️💻]   │
│  [⟲ Undo] [⟳ Redo] [Save]                              │
├──────┬──────────────────────────────────────┤           │
│Sidebar│        Live Preview (iframe)        │           │
│──────│                                      │           │
│ 📑   │  ┌──────────────────────────────┐    │           │
│ ⚙️   │  │  Actual storefront renders   │    │           │
│ 🧩   │  │  with real-time updates      │    │           │
│      │  │                              │    │           │
│Sec-  │  │  Click any element to        │    │           │
│tions │  │  select & edit in sidebar    │    │           │
│Panel │  │                              │    │           │
│      │  └──────────────────────────────┘    │           │
├──────┴──────────────────────────────────────┘           │
│  [AI: Ask for changes] (floating on section hover)      │
└─────────────────────────────────────────────────────────┘
```

### StormCom Appearance Editor Architecture  
```
┌─────────────────────────────────────────────────────────┐
│  Save Bar (sticky top)                                  │
│  [🔴 Unsaved changes] [Reset to Defaults] [Save]        │
├─────────────────────────────────────────────────────────┤
│  Horizontal Tab Bar                                      │
│  [Theme] [Hero] [Sections] [Banners] [Trust] [Social]   │
│  [Newsletter] [Footer]                                   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Single Column Editor Panel                              │
│  ┌─────────────────────────────────────────────┐        │
│  │  Card: Section Title + Description           │        │
│  │  ┌─────────────────────────────────────┐    │        │
│  │  │  Form fields for current section     │    │        │
│  │  │  (no preview, no real-time feedback) │    │        │
│  │  └─────────────────────────────────────┘    │        │
│  └─────────────────────────────────────────────┘        │
│                                                         │
│  (No preview, no sidebar, no multi-panel layout)        │
└─────────────────────────────────────────────────────────┘
```

### Key Architectural Differences

| Aspect | Shopify | StormCom | Gap |
|--------|---------|----------|-----|
| Layout | 3-panel (sidebar + preview + toolbar) | Single column with tabs | Critical |
| Preview | Live iframe rendering storefront | None | Critical |
| Navigation | Left sidebar with collapsible sections | Horizontal tab bar | Moderate |
| Settings | Drill-down panels with back navigation | All-at-once tab content | Moderate |
| Updates | Real-time preview via iframe postMessage | Save → reload cycle | Critical |
| State | Undo/Redo stack with Ctrl+Z/Y | useState with boolean dirty flag | High |

---

## Detailed Feature Analysis

### 3.1 Layout & Navigation

#### Shopify
- **3-panel layout**: Left sidebar (sections/settings), center (live preview), top (toolbar)
- **Sidebar width**: ~400px fixed, with scrollable content
- **Preview**: Fills remaining viewport width
- **Sidebar tabs**: 3 icon-only tabs (Sections, Theme Settings, App Embeds)
- **Drill-down navigation**: Click a section → opens settings panel → back button returns to section list
- **Section groups**: Organized as Header, Template, Footer with clear visual hierarchy
- **Each section shows**: Name, drag handle, actions menu (duplicate/hide/remove)
- **Hover actions**: On each section, reveals: drag handle, "⋮" sub-items menu, remove/hide buttons

#### StormCom
- **Single column**: Full-width Card-based editor within a tabbed layout
- **Tab navigation**: 8 horizontal tabs with icons (Theme, Hero, Sections, Banners, Trust, Social, Newsletter, Footer)
- **No sidebar**: Content fills full width
- **No section grouping**: Each tab shows one area at a time
- **No hover actions**: No inline section actions

#### Gap & Recommendation
**🔴 CRITICAL**: Adopt a 2-panel or 3-panel layout:
```
┌──────────────┬────────────────────────────┐
│ Section List │     Live Preview Pane      │
│ (sidebar)    │     (iframe/component)     │
│              │                            │
│ - Header     │                            │
│ - Hero       │                            │
│ - Products   │                            │
│ - Banners    │                            │
│ - Footer     │                            │
│              │                            │
│ [+ Add]      │                            │
├──────────────┤                            │
│ Settings     │                            │
│ Panel        │                            │
│ (drill-down) │                            │
└──────────────┴────────────────────────────┘
```

**Implementation**: Use CSS Grid or `react-resizable-panels` for split-pane layout. The sidebar should use a drill-down pattern: clicking a section replaces the section list with that section's settings panel, with a back button to return.

---

### 3.2 Live Preview System

#### Shopify
- **Iframe-based**: Preview loads actual storefront at `*.myshopify.com` path within an iframe
- **Real-time updates**: Changes in sidebar settings immediately reflect in the preview
- **Viewport switching**: Desktop, Mobile (narrow viewport), and Fullscreen preview modes
- **Click-to-edit**: Inspector mode lets users click any element in preview to jump to its settings
- **Section highlighting**: Hovering over sidebar items highlights corresponding sections in preview
- **AI overlay**: "Ask for changes" floating button appears when hovering sections in preview

#### StormCom
- **No preview at all**: Users edit form fields blindly with no visual feedback
- **No viewport switching**: No responsive preview
- **No click-to-edit**: Users must manually navigate tabs

#### Gap & Recommendation
**🔴 CRITICAL (Highest Priority)**: Implement a live preview system:

**Option A — Iframe-based** (like Shopify):
- Load the storefront page (`/store/{slug}`) in an iframe
- Use `postMessage` to send config updates from editor to preview
- Storefront page listens for messages and applies config changes via React state

**Option B — Component-based** (faster implementation):
- Create a `<StorefrontPreview>` component that renders a scaled-down version of the storefront
- Pass current `config` state directly as props
- Use `transform: scale(0.5)` inside a container to show full-width preview at half size

**Viewport Switching Implementation**:
```tsx
type ViewportMode = 'desktop' | 'tablet' | 'mobile';
const VIEWPORT_WIDTHS: Record<ViewportMode, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px',
};
// Toggle group in toolbar controlling iframe/preview container width
```

---

### 3.3 Section Management

#### Shopify
- **Section library**: Rich "Add section" dialog with:
  - Search bar
  - Category tabs: Sections / Apps
  - AI "Generate" feature
  - Categories: Banners (8 types), Collections (6 types), Forms (2 types), Layout (3 types), Products (multiple types)
  - Themed icons for each section type
  - Live preview thumbnail on right side while browsing
- **Section actions** (per-section hover):
  - Re-arrange (drag handle)
  - Open sub items menu
  - Remove section (trash icon)
  - Hide section (eye icon)
  - Duplicate
- **Section ordering**: Drag-and-drop reordering within Header/Template/Footer groups
- **3 section zones**: Header zone, Template zone, Footer zone — sections can be added to any zone
- **Total section types available**: 20+ built-in section types

#### StormCom
- **Fixed sections**: 8 tabs for predefined sections, no add/remove flow
- **No section library**: Can't add new section types
- **No drag-and-drop**: Fixed tab order
- **No hide/show**: Can't temporarily disable sections
- **No section duplication**: Can't copy sections

#### Gap & Recommendation
**🔴 CRITICAL**: Implement section management:

1. **Section Registry** — Define available section types:
```typescript
interface SectionDefinition {
  type: string;
  label: string;
  icon: LucideIcon;
  category: 'banner' | 'collection' | 'form' | 'layout' | 'product' | 'social';
  defaultConfig: Record<string, unknown>;
  component: React.ComponentType<SectionEditorProps>;
}
```

2. **Section List Sidebar** — Replace tabs with a sortable sidebar:
```tsx
import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
// Already installed: @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities
```

3. **Section Visibility Toggle** — Each section gets an `enabled: boolean` field

4. **Add Section Dialog** — Use shadcn Dialog with CommandPalette pattern for section search

---

### 3.4 Theme & Color System

#### Shopify
- **Color Schemes**: 7 named color schemes (Scheme 1-7) + "Add scheme" button
- **Each scheme contains**:
  - Background (hex + dynamic source connector)
  - Headings text color
  - Body text color  
  - Links color
  - Hover links color
- **Dynamic source connector**: Each color input has a small plug icon to connect to dynamic/metafield sources
- **Per-section assignment**: Each section can choose which color scheme to use (dropdown)
- **Preview integration**: Changing colors instantly updates in preview
- **Color picker**: Rich color picker with hex input + visual picker + opacity
- **19 theme setting categories**: Logo/favicon, Colors, Typography, Page layout, Animations, Badges, Buttons, Cart, Drawers, Icons, Input fields, Popovers/modals, Prices, Product cards, Search, Swatches, Variant pickers, Checkout, Custom CSS
- **Theme style**: Master preset that sets all global settings at once (like a "style library")

#### StormCom
- **Simple hex inputs**: 3 color fields (primary, secondary, accent) in ThemeSelector
- **Native `<input type="color">`**: Basic browser color picker
- **3 theme templates**: Predefined templates via RadioGroup (Modern, Classic, Minimal)
- **No color scheme system**: Colors apply globally, not per-section
- **No dynamic sources**: Static values only
- **Font size**: Single dropdown (small/base/large)
- **Limited settings**: Only colors + font + template

#### Gap & Recommendation
**🟠 HIGH**: Implement Color Scheme System:

```typescript
interface ColorScheme {
  id: string;
  name: string;
  background: string;
  headingText: string;
  bodyText: string;
  linkColor: string;
  hoverLinkColor: string;
  accentColor: string;
  buttonBackground: string;
  buttonText: string;
}

interface ThemeConfig {
  colorSchemes: ColorScheme[];
  defaultSchemeId: string;
  // Each section references a schemeId
}
```

**Color Picker Enhancement**: 
- Replace `<input type="color">` with shadcn-compatible color picker (e.g., `react-colorful` or custom)
- Add hex input validation (already exists in `handleColorChange`)
- Add preset color swatches
- Add opacity/alpha support

---

### 3.5 Typography System

#### Shopify
- **4 font roles**: Body, Subheading, Heading, Accent — each with independent font family picker
- **Font picker**: Opens full font browser with search, filter, and preview
- **6 heading levels** (H1-H6): Each with independent configuration:
  - Font role (Heading, Accent, Subheading, Body)
  - Size (10px to 184px in graduated steps)
  - Line height (Tight, Normal, Loose)
  - Letter spacing (Tight, Normal, Loose)
  - Case (Default, Uppercase)
- **Paragraph preset**: Size + Line height
- **"Text presets"**: Section label explaining "Sizes automatically scale for all screen sizes"
- **Responsive by default**: Font sizes auto-scale between mobile and desktop

#### StormCom
- **Single font size control**: Dropdown (small/base/large) in ThemeSelector
- **No font family picker**: Not implemented
- **No heading level configuration**: All headings use same size
- **No line height/letter spacing/case controls**: Not available
- **No responsive scaling**: Static sizes only

#### Gap & Recommendation
**🟡 MEDIUM-HIGH**: Implement Typography System:

```typescript
interface TypographyConfig {
  fonts: {
    body: FontConfig;
    subheading: FontConfig;
    heading: FontConfig;
    accent: FontConfig;
  };
  headings: {
    h1: HeadingPreset;
    h2: HeadingPreset;
    h3: HeadingPreset;
    h4: HeadingPreset;
    h5: HeadingPreset;
    h6: HeadingPreset;
  };
  paragraph: {
    size: string;
    lineHeight: 'tight' | 'normal' | 'loose';
  };
}

interface HeadingPreset {
  fontRole: 'heading' | 'accent' | 'subheading' | 'body';
  size: string;
  lineHeight: 'tight' | 'normal' | 'loose';
  letterSpacing: 'tight' | 'normal' | 'loose';
  textCase: 'default' | 'uppercase';
}
```

---

### 3.6 Template/Page Management

#### Shopify
- **Page selector dropdown** in toolbar with search and categorized pages:
  - **Store pages**: Home page, Products, Collections, Collections list, Gift card
  - **System pages**: Cart, Checkout
  - **Content pages**: Pages (expandable), Blogs (expandable), Blog posts (expandable)
  - **Utility pages**: Search, Password, 404 page
  - **Custom**: Create metaobject template
- **Search**: "Search online store" input for quick page finding
- **Per-page sections**: Each page type has its own section arrangement
- **Template inheritance**: Templates define default sections, pages inherit and can override

#### StormCom
- **Single page only**: Appearance editor only customizes the home page storefront
- **No page type switching**: Can't customize collection pages, product pages, etc.
- **No template system**: All pages share one configuration

#### Gap & Recommendation
**🟡 MEDIUM** (Phase 2): Implement page-type awareness later when storefront has multiple page types. For now, focus on the home page editor. Add a page selector when product detail, collection, and other page types are ready.

---

### 3.7 Undo/Redo & Save Workflow

#### Shopify
- **Undo button**: Toolbar button with `Ctrl+Z` shortcut — reverts most recent change
- **Redo button**: Toolbar button with `Ctrl+Y` shortcut — re-applies reverted change
- **Disabled state**: Both buttons disabled when no actions to undo/redo
- **Save button**: Always visible, disabled when no changes, primary green when active
- **Auto-save draft**: Changes are saved as a draft automatically (not published until Save)
- **Keyboard shortcut**: `Ctrl+S` to save

#### StormCom
- **No undo/redo**: Users can only "Reset to Defaults" (nuclear option)
- **Manual save**: Click "Save Changes" button
- **Dirty tracking**: Boolean `hasChanges` flag with amber visual indicator
- **No autosave**: Changes lost on navigation without save

#### Gap & Recommendation
**🟠 HIGH**: Implement undo/redo using zustand + zundo (both already installed):

```tsx
import { create } from 'zustand';
import { temporal } from 'zundo';

const useEditorStore = create(
  temporal(
    (set) => ({
      config: initialConfig,
      updateConfig: (updates: Partial<StorefrontConfig>) =>
        set((state) => ({ config: { ...state.config, ...updates } })),
    }),
    { limit: 50 } // Keep last 50 states
  )
);

// In toolbar:
const { undo, redo, pastStates, futureStates } = useEditorStore.temporal.getState();
<Button onClick={undo} disabled={pastStates.length === 0}>
  <Undo2 className="h-4 w-4" />
</Button>
<Button onClick={redo} disabled={futureStates.length === 0}>
  <Redo2 className="h-4 w-4" />
</Button>
```

**Autosave**: Debounced save after 3s of inactivity:
```tsx
useEffect(() => {
  if (!hasChanges) return;
  const timer = setTimeout(() => saveDraft(), 3000);
  return () => clearTimeout(timer);
}, [config, hasChanges]);
```

---

### 3.8 Keyboard Shortcuts

#### Shopify (Full List)
**General:**
| Shortcut | Action |
|----------|--------|
| `Ctrl+Z` | Undo |
| `Ctrl+Y` | Redo |
| `Ctrl+S` | Save |
| `Ctrl+/` | See all shortcuts |

**Tools:**
| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+I` | Preview inspector |
| `⊞+Ctrl+I` | Preview mode |
| `Ctrl+.` | Sidekick (AI) |

**Navigation:**
| Shortcut | Action |
|----------|--------|
| `⊞+Ctrl+1` | Sections panel |
| `⊞+Ctrl+2` | Theme Settings panel |
| `⊞+Ctrl+3` | App Embeds panel |

**Sections & Blocks:**
| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+H` | Hide & show section |
| `Shift+Backspace` | Remove section |
| `Shift+↑` | Select previous section |
| `Shift+↓` | Select next section |
| `Shift+Enter` | Open selected element |
| `Ctrl+Shift+O` | Expand all sections |
| `Ctrl+Shift+P` | Collapse all sections |

#### StormCom
- **No keyboard shortcuts at all**

#### Gap & Recommendation
**🟢 LOW-MEDIUM**: Add essential shortcuts:
- `Ctrl+S` → Save
- `Ctrl+Z` → Undo  
- `Ctrl+Y` → Redo
- `?` → Show shortcuts dialog

```tsx
useEffect(() => {
  const handler = (e: KeyboardEvent) => {
    if (e.ctrlKey && e.key === 's') { e.preventDefault(); saveChanges(); }
    if (e.ctrlKey && e.key === 'z') { e.preventDefault(); undo(); }
    if (e.ctrlKey && e.key === 'y') { e.preventDefault(); redo(); }
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}, []);
```

---

### 3.9 Inspector Mode

#### Shopify
- **Toggle button** in toolbar: "Activate/Deactivate inspector"
- **Click-to-edit**: When active, clicking any element in the preview iframe jumps to its corresponding settings panel in the sidebar
- **Visual feedback**: Hovering elements in preview highlights them with blue outline
- **Keyboard shortcut**: `Ctrl+Shift+I`

#### StormCom
- **Not implemented**: Users must manually navigate tabs to find settings

#### Gap & Recommendation
**🟢 MEDIUM** (Phase 3): Implement after live preview is in place. Requires:
1. Preview iframe with `postMessage` bridge
2. Section data attributes in storefront for element identification
3. Click handler in preview that sends section ID back to editor

---

### 3.10 AI Features

#### Shopify
- **Sidekick**: AI assistant accessible via toolbar button (`Ctrl+.`)
- **"Ask for changes"**: Floating AI toolbar appears on section hover in preview
- **AI Theme Generator**: On themes page, "Design your store in seconds" with text prompt input
- **"Generate" section**: In "Add section" dialog, AI can generate new section content

#### StormCom
- **No AI features**

#### Gap & Recommendation
**🟢 LOW** (Phase 4): AI features are nice but not critical for MVP. Focus on core editor UX first. Can add:
- AI color palette generation (call OpenAI with brand description → suggest 5-color palette)
- AI hero text generation (given store name/niche → generate headline + description)

---

### 3.11 App Embeds & Extensibility

#### Shopify
- **App Embeds panel**: Third sidebar tab showing installed theme-aware apps
- **Search bar**: Find app embeds
- **Recommended apps**: Shows uninstalled apps with ratings and install buttons (e.g., Shopify Forms 4.3★, Shopify Inbox 4.7★)
- **App Store link**: Direct link to theme-compatible apps

#### StormCom
- **No extensibility system**: Fixed set of sections

#### Gap & Recommendation
**🟢 LOW** (Future): Not relevant until StormCom has a plugin/extension ecosystem. The app embeds concept could inspire a "widget marketplace" in the future.

---

### 3.12 Theme Marketplace

#### Shopify
- **Current theme card**: Shows theme thumbnail, name, version, "Current theme" badge, "Edit theme" button
- **Desktop + Mobile preview**: Side-by-side previews of current theme
- **AI Theme Generator**: "Design your store in seconds" prompt field with "Generate themes" button
- **Popular free themes gallery**: Horizontal scroll of 5 themes (Horizon, Tinker, Savor, Atelier, Ritual) with "Add" buttons
- **Theme actions dropdown**: More actions (⋮) per theme — rename, duplicate, download, etc.
- **Import theme**: Upload .zip theme file
- **Visit Theme Store**: Link to full theme marketplace
- **Version info**: Shows version number with update availability

#### StormCom
- **3 template presets**: Modern, Classic, Minimal (RadioGroup in ThemeSelector)
- **No theme marketplace**: Fixed set of templates
- **No theme import/export**: Can't share themes
- **No versioning**: No theme version tracking

#### Gap & Recommendation
**🟡 MEDIUM**: Enhance template system:
1. **Expand templates**: Add 3-5 more industry-specific templates (Food, Fashion, Electronics, Beauty, General)
2. **Template preview screenshots**: Show preview images for each template
3. **Template export/import**: Allow JSON export of config for sharing
4. **One-click apply**: Show confirmation dialog before applying template (resets current config)

---

## Accessibility Audit

### Shopify Accessibility Patterns Observed
| Pattern | Implementation | StormCom Status |
|---------|---------------|-----------------|
| Skip links | "Skip to content", "Skip to editing sidebar" | ❌ Missing |
| ARIA roles | `banner`, `navigation`, `complementary`, `main` | ❌ Missing in editor |
| ARIA labels | All buttons have descriptive labels | ⚠️ Partial |
| ARIA pressed | Toggle buttons use `[pressed]` state | ❌ Not used |
| Keyboard navigation | Full Tab order + shortcuts | ❌ No shortcuts |
| Screen reader text | Hidden labels for icon-only buttons | ⚠️ Partial |
| Focus management | Drill-down panels auto-focus heading | ❌ Not managed |
| Status regions | `status` roles for dynamic updates | ❌ Missing |
| Disabled states | Semantic `[disabled]` on Save/Undo/Redo | ✅ Exists |
| Color contrast | High contrast in all panels | ✅ shadcn handles |

### Recommendations
1. Add `aria-label` to all icon-only buttons in sidebar
2. Add skip links at top of editor
3. Use `role="status"` for save state indicator
4. Add `aria-pressed` to toggle buttons (inspector, viewport modes)
5. Manage focus: when drilling into a section's settings, focus the back button or heading

---

## Performance Patterns

### Shopify Performance Techniques
1. **Iframe isolation**: Preview renders in separate document context — editor JS doesn't interfere with preview JS
2. **Lazy section loading**: Section settings panels load on demand when clicked
3. **Debounced updates**: Preview doesn't re-render on every keystroke; changes are debounced
4. **Image optimization**: All preview images use `srcset` and `loading="lazy"`
5. **Skeleton loading**: Preview shows loading states during transition
6. **CDN-hosted fonts**: Fonts loaded from Shopify CDN

### StormCom Performance Recommendations
1. **Lazy load sub-editors** — Current code imports all 8 editors upfront:
   ```tsx
   // Current: ALL editors loaded at mount
   import { ThemeSelector } from "..."; // 356 lines
   import { HeroEditor } from "...";    // ~200 lines
   import { TrustBadgesEditor } from "..."; // etc.
   ```
   **Fix**: Use `React.lazy()` + `<Suspense>`:
   ```tsx
   const ThemeSelector = React.lazy(() => import('@/components/dashboard/storefront/theme-selector'));
   const HeroEditor = React.lazy(() => import('@/components/dashboard/storefront/hero-editor'));
   ```

2. **Memoize sub-components** with `React.memo` to prevent re-renders on unrelated config changes
3. **Virtualize long lists** in section editors (e.g., color swatches, font lists)

---

## Gap Analysis Matrix

| Feature | Shopify | StormCom | Priority | Effort | Dependencies |
|---------|---------|----------|----------|--------|-------------|
| Split-pane layout | ✅ 3-panel | ❌ Single column | P0 | High | react-resizable-panels |
| Live preview | ✅ iframe | ❌ None | P0 | High | Storefront refactor |
| Viewport switching | ✅ Desktop/Mobile/Full | ❌ None | P1 | Medium | Preview first |
| Drag-and-drop sections | ✅ Full DnD | ❌ Fixed tabs | P0 | Medium | @dnd-kit (installed) |
| Undo/Redo | ✅ Ctrl+Z/Y | ❌ None | P1 | Medium | zustand+zundo (installed) |
| Color schemes | ✅ 7 named schemes | ❌ 3 basic hex inputs | P2 | Medium | Type extensions |
| Typography system | ✅ 4 fonts + 6 heading presets | ❌ Single size dropdown | P2 | Medium | Type extensions |
| Section library/add | ✅ 20+ section types | ❌ Fixed 8 sections | P1 | High | Section registry |
| Section hide/show | ✅ Eye toggle | ❌ None | P1 | Low | Config schema |
| Section duplication | ✅ Duplicate action | ❌ None | P2 | Low | Section registry |
| Inspector (click-to-edit) | ✅ Toggle button | ❌ None | P3 | High | Preview first |
| Keyboard shortcuts | ✅ 16 shortcuts | ❌ None | P2 | Low | Event listeners |
| Page selector | ✅ 14+ page types | ❌ Home only | P3 | High | Multi-page storefront |
| Autosave | ✅ Draft recovery | ❌ Manual save only | P2 | Low | Debounced save |
| Theme marketplace | ✅ Full store + AI | Partial (3 templates) | P3 | Medium | Template expansion |
| App embeds | ✅ Extension panel | ❌ None | P4 | High | Plugin system |
| AI features | ✅ Sidekick + Generate | ❌ None | P4 | High | AI integration |
| Skip links | ✅ 2 skip links | ❌ None | P2 | Low | HTML changes |
| ARIA roles | ✅ Full semantic | ⚠️ Partial | P2 | Low | HTML changes |
| Breadcrumb nav | ✅ Section > Setting | ❌ None | P2 | Low | UI component |
| Custom CSS editor | ✅ Code editor | ❌ None | P3 | Medium | Monaco/CodeMirror |
| Theme versioning | ✅ Version display | ❌ None | P4 | Low | Schema change |
| Import/Export | ✅ ZIP import | ❌ None | P3 | Medium | File handling |

---

## Priority Implementation Roadmap

### Phase 1: Foundation (2-3 weeks) — P0 Items
> **Goal**: Transform from single-column form editor to split-pane visual editor

1. **Split-pane layout** 
   - Install `react-resizable-panels` (or use CSS Grid)
   - Left panel: Section list sidebar
   - Right panel: Live preview container
   - Responsive: Collapse to tabs on mobile

2. **Live preview (Component-based MVP)**
   - Create `<StorefrontPreview config={config} viewport={viewport} />`
   - Render a scaled version of the storefront using same components
   - Wrap in container with `overflow: hidden; transform: scale(0.6)`

3. **Section list sidebar with drag-and-drop**
   - Replace horizontal tabs with vertical sortable list
   - Use `@dnd-kit/sortable` for reordering
   - Config schema: `sections: { id, type, enabled, order, config }[]`

### Phase 2: State & Interactions (1-2 weeks) — P1 Items
> **Goal**: Add professional editing workflows

4. **Undo/Redo with zustand + zundo**
   - Migrate from `useState` to zustand store with temporal middleware
   - Add Undo/Redo buttons to toolbar
   - Keyboard shortcuts: `Ctrl+Z`, `Ctrl+Y`, `Ctrl+S`

5. **Viewport switching** 
   - Add Desktop/Tablet/Mobile toggle in toolbar
   - Control preview container width
   - Icons from Lucide: `Monitor`, `Tablet`, `Smartphone`

6. **Section hide/show toggle**
   - Add `enabled` boolean to each section config
   - Eye icon toggle in section list
   - Hidden sections show dimmed with strikethrough

7. **Section add/remove**
   - "Add Section" button at bottom of section list
   - Opens Command dialog (shadcn) with section type search
   - Remove section with confirmation dialog

### Phase 3: Design System (2 weeks) — P2 Items
> **Goal**: Match Shopify's design customization depth

8. **Color Scheme System**
   - Define `ColorScheme` interface with 5-8 color tokens
   - Support multiple named schemes
   - Section-level scheme assignment
   - Enhanced color picker (replace native `<input type="color">`)

9. **Typography Presets**
   - 4 font roles (body, heading, subheading, accent)
   - Per-heading-level configuration (H1-H6)
   - Size, line-height, letter-spacing, text-case controls
   - Responsive auto-scaling note

10. **Keyboard shortcuts**
    - Global event listener for Ctrl+Z/Y/S
    - Shortcuts dialog (triggered by `?` key)
    - Section navigation with Shift+↑/↓

11. **Autosave with draft**
    - Debounced save after 3s of inactivity
    - Visual indicator: "Auto-saved at HH:MM"
    - Don't publish until explicit Save

12. **Accessibility improvements**
    - Skip links
    - ARIA labels on all icon buttons
    - Focus management for drill-down
    - Status region for save state

### Phase 4: Advanced (3-4 weeks) — P3-P4 Items
> **Goal**: Premium editor experience

13. **Inspector mode** (click-to-edit via preview)
14. **Custom CSS editor** (Monaco/CodeMirror)
15. **Template expansion** (8-10 industry templates with preview images)
16. **Config export/import** (JSON download/upload)
17. **Page-type awareness** (product page, collection page, etc.)

---

## Technical Recommendations

### State Management Migration
```
Current: useState + useCallback + setHasChanges(true)
Target:  zustand store + zundo temporal middleware
```

**Benefits**:
- Built-in undo/redo via zundo
- Centralized store accessible by all sub-editors
- Action history tracking
- Middleware for autosave
- Devtools integration

### Config Schema Evolution
```typescript
// Current (flat)
interface StorefrontConfig {
  theme: ThemeConfig;
  hero: HeroConfig;
  featuredProducts: FeaturedProductsConfig;
  // ... one field per section type
}

// Proposed (section-based, like Shopify)
interface StorefrontConfig {
  version: number; // Schema version for migrations
  theme: {
    colorSchemes: ColorScheme[];
    typography: TypographyConfig;
    defaultColorSchemeId: string;
  };
  sections: Section[]; // Ordered array of sections
}

interface Section {
  id: string; // UUID
  type: SectionType; // 'hero' | 'featured-products' | 'banner' | etc.
  enabled: boolean;
  order: number;
  colorSchemeId?: string; // Optional per-section color scheme
  config: Record<string, unknown>; // Section-specific settings
}
```

### Component Architecture
```
src/
  components/
    dashboard/
      storefront/
        editor/                     # New directory structure
          AppearanceEditor.tsx       # Root orchestrator
          EditorToolbar.tsx          # Save, Undo/Redo, Viewport
          SectionSidebar.tsx         # Sortable section list
          SectionSettingsPanel.tsx   # Drill-down settings
          PreviewPane.tsx            # Live preview container
          SectionPicker.tsx          # Add section dialog
          KeyboardShortcuts.tsx      # Shortcuts dialog
          hooks/
            useEditorStore.ts        # zustand + zundo store
            useKeyboardShortcuts.ts  # Shortcut handlers
            useAutoSave.ts           # Debounced autosave
          sections/                  # Section-specific editors
            HeroEditor.tsx
            FeaturedCollectionEditor.tsx
            BannerEditor.tsx
            TrustBadgesEditor.tsx
            TestimonialsEditor.tsx
            NewsletterEditor.tsx
            FooterEditor.tsx
            CustomSectionEditor.tsx
```

---

## Component Architecture Proposals

### 1. SectionSidebar (DnD-enabled)
```tsx
// Uses @dnd-kit/sortable (already installed)
export function SectionSidebar({
  sections,
  activeSection,
  onSectionSelect,
  onSectionReorder,
  onSectionToggle,
  onSectionRemove,
  onAddSection,
}: SectionSidebarProps) {
  return (
    <DndContext onDragEnd={handleDragEnd} collisionDetection={closestCenter}>
      <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
        {sections.map((section) => (
          <SortableSectionItem
            key={section.id}
            section={section}
            isActive={activeSection === section.id}
            onClick={() => onSectionSelect(section.id)}
            onToggle={() => onSectionToggle(section.id)}
            onRemove={() => onSectionRemove(section.id)}
          />
        ))}
      </SortableContext>
      <Button variant="outline" onClick={onAddSection} className="w-full mt-2">
        <Plus className="h-4 w-4 mr-2" /> Add Section
      </Button>
    </DndContext>
  );
}
```

### 2. PreviewPane (Viewport-aware)
```tsx
export function PreviewPane({ config, viewport }: PreviewPaneProps) {
  const previewWidth = {
    desktop: '100%',
    tablet: '768px', 
    mobile: '375px',
  }[viewport];

  return (
    <div className="flex items-start justify-center h-full bg-muted/30 overflow-auto p-4">
      <div
        className="border rounded-lg shadow-sm bg-white overflow-hidden transition-all duration-300"
        style={{ width: previewWidth, maxWidth: '100%' }}
      >
        <StorefrontPreview config={config} />
      </div>
    </div>
  );
}
```

### 3. EditorToolbar
```tsx
export function EditorToolbar({
  hasChanges,
  isSaving,
  viewport,
  onViewportChange,
  onSave,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: EditorToolbarProps) {
  return (
    <div className="flex items-center justify-between border-b px-4 py-2 bg-background">
      {/* Left: Status */}
      <div className="flex items-center gap-2">
        {hasChanges && (
          <Badge variant="secondary" className="gap-1">
            <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            Unsaved
          </Badge>
        )}
      </div>

      {/* Center: Viewport + Inspector */}
      <div className="flex items-center gap-1">
        <ToggleGroup type="single" value={viewport} onValueChange={onViewportChange}>
          <ToggleGroupItem value="desktop"><Monitor className="h-4 w-4" /></ToggleGroupItem>
          <ToggleGroupItem value="tablet"><Tablet className="h-4 w-4" /></ToggleGroupItem>
          <ToggleGroupItem value="mobile"><Smartphone className="h-4 w-4" /></ToggleGroupItem>
        </ToggleGroup>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={onUndo} disabled={!canUndo}>
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={onRedo} disabled={!canRedo}>
          <Redo2 className="h-4 w-4" />
        </Button>
        <Button size="sm" onClick={onSave} disabled={!hasChanges || isSaving}>
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          Save
        </Button>
      </div>
    </div>
  );
}
```

---

## Conclusion

StormCom's appearance editor has a solid foundation with its organized tab structure, 8 section editors, and save/reset workflow. However, it significantly trails Shopify's editor in three critical dimensions:

1. **Visual feedback** — No live preview means users edit blindly
2. **Interaction patterns** — No drag-and-drop, undo/redo, or keyboard shortcuts
3. **Design depth** — Basic color/font controls vs. Shopify's comprehensive design system

The good news: **StormCom already has the dependencies installed** (zustand, zundo, @dnd-kit) and the component architecture is clean enough for incremental transformation. The recommended 4-phase roadmap prioritizes the highest-impact changes first (live preview + DnD + undo/redo) before tackling design system depth.

**Estimated total effort**: 8-12 weeks for Phases 1-3, achieving 80% feature parity with Shopify's editor.

---

## Appendix: Screenshots Reference

| File | Description |
|------|-------------|
| `shopify-typography-settings.png` | Typography settings panel with font pickers and text presets |
| `shopify-page-selector.png` | Page selector dropdown with search and categorized pages |
| `shopify-keyboard-shortcuts.png` | Full keyboard shortcuts dialog with 16 shortcuts |
| `shopify-app-embeds.png` | App embeds panel with recommended apps |
| `shopify-themes-page.png` | Themes management page with AI generator and free themes |
| `shopify-themes-scrolled-2.png` | Themes page lower section with current theme details |
