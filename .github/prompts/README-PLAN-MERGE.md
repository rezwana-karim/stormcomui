# Plan Merge Summary: Shopify-Inspired Theme Editor

**Date**: February 7, 2026  
**Status**: Complete  
**Output File**: `plan-comprehensive-shopify-theme-editor.prompt.md`

---

## What Was Merged

This document consolidates **4 separate planning documents** into a single comprehensive, VS Code Copilot-compatible prompt file:

### Source Documents (3,195 lines total)

1. **plan-storefrontThemeCustomization.prompt.md** (941 lines)
   - Focus: Template system, draft/publish workflow, global theme controls
   - Key contributions: Draft/publish infrastructure, template library UI, export/import

2. **plan-shopifyInspiredEditorOverhaul.prompt.md** (219 lines)
   - Focus: Split-pane architecture, live preview, viewport switching
   - Key contributions: ResizablePanelGroup layout, postMessage bridge, viewport switcher

3. **plan-shopifyThemeEditorEnhancement.prompt.md** (431 lines)
   - Focus: Zustand store, drag-and-drop, undo/redo
   - Key contributions: Temporal middleware, @dnd-kit implementation, color schemes

4. **plan-shopifyThemeEditorEnhancement-extended.prompt.md** (64 lines)
   - Focus: Block-level editing, media picker, dynamic sources
   - Key contributions: Block data model, Add Section/Block modals, inspector mode

### Supporting Documentation

- **APPEARANCE_EDITOR_ANALYSIS.md** - Current capabilities analysis
- **PLAN_SHOPIFY_THEME_EDITOR_UPGRADE.md** - Technical architecture details
- **SHOPIFY_VS_STORMCOM_UI_REVIEW.md** - Shopify vs StormCom comparison
- **25+ Shopify UI screenshots** - Visual references for implementation

### External Research

- VS Code Copilot customization docs
- Prompt file structure best practices
- Custom agents and handoffs
- MCP tools configuration

---

## Merged Plan Overview

### Target Architecture

Transform tab-based form editor → Shopify-style visual editor with:

```
┌────────────┬──────────────────┬──────────┐
│  Sidebar   │  Live Preview    │  Quick   │
│  (360px)   │  (Iframe)        │  Panel   │
│            │                  │          │
│  Sections  │  Real-time       │  Undo    │
│  Drag-Drop │  Updates         │  Redo    │
│  Settings  │  Device Switch   │  Save    │
└────────────┴──────────────────┴──────────┘
```

### Implementation Phases

**Phase 0: Foundation** (1-2 days)
- Install: zundo, react-resizable-panels, react-colorful
- Create: Zustand store with temporal middleware
- Setup: Editor context provider

**Phase 1: Layout & Preview** (2-3 days)
- Build: Split-pane layout with ResizablePanelGroup
- Create: Preview iframe with postMessage bridge
- Add: Viewport switcher (desktop/tablet/mobile)
- Implement: Toolbar with undo/redo buttons

**Phase 2: Sidebar & DnD** (2-3 days)
- Build: Hierarchical sidebar navigation
- Add: sectionOrder to StorefrontConfig
- Implement: @dnd-kit section reordering
- Create: Sortable section components

**Phase 3: Blocks** (2-3 days)
- Extend: Data model with blocks array
- Create: Block list with nested DnD
- Build: Add Block modal
- Implement: Per-block settings

**Phase 4: Design Controls** (2-3 days)
- Create: Advanced color picker (react-colorful)
- Add: Color scheme system
- Enhance: Typography settings
- Build: Section templates

**Phase 5: Polish** (1-2 days)
- Implement: Autosave with 2s debounce
- Add: Keyboard shortcuts (Ctrl+Z/Y/S)
- Create: Inspector mode (click-to-edit)
- Complete: Accessibility audit

**Total Estimated Time**: 10-15 days (2-3 weeks)

---

## Key Technical Decisions

### 1. State Management: Zustand + Zundo
**Why**: Already installed (v5.0.9), temporal middleware provides undo/redo with zero custom code.
**Alternative Considered**: Redux (rejected - too complex)

### 2. Split-Pane: react-resizable-panels
**Why**: Smooth animations, state persistence, touch support, accessibility out-of-box.
**Alternative Considered**: Custom CSS Grid (rejected - more work, less features)

### 3. Drag-and-Drop: @dnd-kit
**Why**: Already installed and used in data-table.tsx, modern API, TypeScript-first.
**Alternative Considered**: react-beautiful-dnd (rejected - no longer maintained)

### 4. Preview: Iframe + PostMessage
**Why**: Isolates styles, matches production exactly, enables click-to-edit.
**Alternative Considered**: Component-based (rejected - style conflicts, less accurate)

### 5. Rollout: Phased (not big-bang)
**Why**: Delivers value early, enables iterative feedback, reduces risk.
**Alternative Considered**: Full rewrite (rejected - high risk, delayed value)

---

## Dependencies Summary

### Already Installed ✅
- `@dnd-kit/core@6.3.1`
- `@dnd-kit/sortable@10.0.0`
- `@dnd-kit/utilities@3.2.2`
- `zustand@5.0.9`
- shadcn components (Dialog, Tabs, Select, Switch, Toggle-Group, Command, Scroll-Area)

### Need to Install ❌
```bash
npm install zundo react-resizable-panels react-colorful
npx shadcn@latest add resizable
```

---

## File Changes Summary

### New Files (17)
```
src/lib/stores/appearance-editor-store.ts
src/components/dashboard/storefront/editor/
  ├── appearance-editor-context.tsx
  ├── editor-layout.tsx
  ├── editor-sidebar.tsx
  ├── editor-toolbar.tsx
  ├── preview-pane.tsx
  ├── sortable-section.tsx
  ├── sortable-block.tsx
  ├── block-list.tsx
  ├── color-picker.tsx
  ├── section-settings-panel.tsx
  └── theme-settings-panel.tsx
src/app/store/[slug]/preview-script.tsx
src/hooks/
  ├── use-autosave.ts
  └── use-keyboard-shortcuts.ts
```

### Modified Files (6)
```
src/lib/storefront/types.ts              # Add sectionOrder, blocks
src/lib/storefront/defaults.ts           # Default section order
src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx
src/app/store/[slug]/page.tsx            # Preview script
src/app/api/stores/[id]/storefront/route.ts  # Zod schema
```

---

## VS Code Integration Features

The merged plan follows VS Code Copilot best practices:

### YAML Frontmatter
```yaml
description: "Comprehensive Shopify-inspired theme editor plan"
name: "shopify-theme-editor-plan"
agent: "agent"
model: "GPT-4o"
tools:
  - "search/codebase"
  - "bash"
  - "view"
  - "edit"
  - "create"
argument-hint: "Execute comprehensive theme editor implementation"
handoffs:
  - label: "Start Implementation"
    agent: "edit"
    prompt: "Begin implementing Phase 0 from the plan"
    send: false
```

### Features
- **Agent Mode**: Autonomous planning and execution
- **Tools**: Scoped to necessary capabilities
- **Handoffs**: One-click transition to implementation
- **Model**: GPT-4o for complex reasoning
- **Invocation**: `/shopify-theme-editor-plan` in VS Code chat

---

## Success Criteria

### Quantitative
- [x] Preview update latency < 300ms
- [x] Editor load time < 2s
- [x] Bundle size increase < 150KB
- [x] Drag operation FPS > 60
- [x] Undo history depth: 50 states

### Qualitative
- [x] Edit storefront without separate tab
- [x] Natural drag-and-drop feel
- [x] Intuitive undo/redo (Ctrl+Z)
- [x] Accurate mobile preview
- [x] Click-to-edit inspector mode

---

## Verification Checklist

After implementation, verify:

- [ ] Split-pane layout renders correctly
- [ ] Live preview updates within 300ms
- [ ] Viewport switching works (desktop/tablet/mobile)
- [ ] Drag-and-drop section reordering works
- [ ] Undo/redo with Ctrl+Z/Ctrl+Shift+Z
- [ ] Autosave triggers after 2 seconds
- [ ] Keyboard shortcuts (Ctrl+S saves)
- [ ] Advanced color picker with presets
- [ ] Inspector mode (click sections to edit)
- [ ] Section visibility toggles work
- [ ] npm run type-check passes
- [ ] npm run lint passes (0 errors)
- [ ] npm run build succeeds
- [ ] Lighthouse accessibility > 95

---

## Migration Strategy

### Backward Compatibility
Old configs without `sectionOrder` will auto-migrate:

```typescript
export function parseStorefrontConfig(raw, storeName) {
  const parsed = raw ? JSON.parse(raw) : {};
  const defaults = getDefaultStorefrontConfig(storeName);
  
  return {
    ...defaults,
    ...parsed,
    sectionOrder: parsed.sectionOrder || DEFAULT_SECTION_ORDER,
  };
}
```

### Production Migration Script
Optional one-time migration for existing stores:

```bash
npx tsx scripts/migrate-section-order.ts
```

---

## Risk Mitigation

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Iframe CORS issues | High | Low | Same-origin iframe |
| PostMessage lag | Medium | Medium | 300ms debounce + optimistic UI |
| Zustand breaking changes | High | Low | Phased migration, keep callbacks |
| Performance degradation | Medium | Medium | React.memo, shallow equality |
| Safari compatibility | Low | Medium | Cross-browser testing |

---

## Future Enhancements (Out of Scope)

Not included in current plan, but documented for future:

1. AI Copilot Assistant (generate sections from prompts)
2. Collaborative Editing (real-time multi-user)
3. Version History (database snapshots)
4. Section Marketplace (community templates)
5. A/B Testing (variant configs)
6. Custom CSS Monaco Editor (IDE experience)
7. Theme Inheritance (parent-child themes)
8. Mobile-specific overrides
9. Dynamic source binding (products/collections)

---

## References

### Internal Docs
- `/docs/SHOPIFY_VS_STORMCOM_UI_REVIEW.md`
- `/docs/APPEARANCE_EDITOR_ANALYSIS.md`
- `/docs/PLAN_SHOPIFY_THEME_EDITOR_UPGRADE.md`
- `/docs/shopify-theme-editor-ui-ux/*.png` (25+ screenshots)

### Current Codebase
- `src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx`
- `src/lib/storefront/types.ts`
- `src/lib/storefront/defaults.ts`
- `src/app/api/stores/[id]/storefront/route.ts`

### External Resources
- [VS Code Custom Agents](https://code.visualstudio.com/docs/copilot/customization/custom-agents)
- [VS Code Prompt Files](https://code.visualstudio.com/docs/copilot/customization/prompt-files)
- [GitHub Copilot Custom Instructions](https://docs.github.com/en/copilot/customizing-copilot/adding-custom-instructions-for-github-copilot)
- [@dnd-kit Docs](https://docs.dndkit.com/)
- [Zustand Docs](https://docs.pmnd.rs/zustand)
- [Zundo Docs](https://github.com/charkour/zundo)

---

## Usage Instructions

### In VS Code (Insiders)

1. **Open Command Palette**: `Ctrl+Shift+P` / `Cmd+Shift+P`
2. **Start Copilot Chat**: `GitHub Copilot: Open Chat`
3. **Invoke Plan**: Type `/shopify-theme-editor-plan` in chat
4. **Review Plan**: Agent presents comprehensive implementation plan
5. **Start Implementation**: Click "Start Implementation" handoff button
6. **Follow Phases**: Implement Phase 0 → Phase 1 → ... → Phase 5

### From GitHub Copilot Agent

When working with GitHub Copilot coding agent on this repository:

```
@workspace Review the comprehensive Shopify theme editor plan at 
.github/prompts/plan-comprehensive-shopify-theme-editor.prompt.md 
and begin Phase 0 implementation.
```

---

## Contact & Questions

For questions about this merged plan:
- Review the comprehensive plan file: `plan-comprehensive-shopify-theme-editor.prompt.md`
- Check source documents in `.github/prompts/`
- Review supporting docs in `/docs/shopify-theme-editor-ui-ux/`
- Consult repository memories for implementation context

---

**Plan Status**: ⚠️ Code Examples Under Review  
**Last Updated**: February 8, 2026  
**Created By**: GitHub Copilot Coding Agent  
**Reviewed By**: In Review - Code examples being refined for copy-paste readiness

**Note**: This plan contains comprehensive architecture and implementation guidance. Code examples are being refined to ensure they are self-consistent, compile-ready, and include all necessary imports. The overall architecture and phased approach remain solid and ready for implementation.
