# Plan: Shopify-Inspired Live Preview & Interactive Theme Editor

**TL;DR**: Transform StormCom's form-based appearance editor into Shopify's proven multi-panel architecture with live iframe preview, drag-and-drop section management, undo/redo, viewport switching, and autosave. Leverage existing dependencies (@dnd-kit, zustand already installed) while adding minimal new packages (zundo, react-resizable-panels, react-colorful). The current editor in `appearance-editor.tsx` uses simple `useState` with manual saves; we'll migrate to zustand store with persistent history, enable real-time preview via iframe communication, and implement drag-and-drop using installed @dnd-kit packages. Priority is split-pane layout + live preview (P0), then state management upgrade (P0), drag-and-drop (P0), followed by undo/redo (P1) and autosave (P1). Deliver in 4 phased milestones over 4-5 weeks.

**Steps**

1. **Install Missing Dependencies**
   - Run `npm install zundo react-resizable-panels react-colorful` to add undo/redo support, split-pane layout, and advanced color picker
   - Verify installation in `package.json`
   - Already have: @dnd-kit (6.3.1), zustand (5.0.9) - no additional DnD packages needed

2. **Create Zustand State Store with Undo/Redo**
   - Create `src/lib/stores/appearance-editor-store.ts` with zustand store for `StorefrontConfig`
   - Integrate `temporal()` middleware from zundo for undo/redo history (max 50 states)
   - Add actions: `updateConfig`, `resetConfig`, `undo`, `redo`, `saveConfig` (with API call)
   - Replace `useState` in `appearance-editor.tsx:52-57` with `useEditorStore()`

3. **Refactor Layout to Split-Pane Architecture**
   - Modify `appearance-editor.tsx` to use `ResizablePanelGroup` from react-resizable-panels
   - Left panel (40% width, min 360px): Settings panel with vertical tabs (Sections, Theme Settings)
   - Right panel (60% width): Live preview iframe container
   - Top toolbar: Exit button, theme name, status badge, Undo/Redo buttons, viewport switcher, Save button
   - Remove horizontal tab layout (lines 112-178), replace with vertical sidebar navigation

4. **Build Live Preview Component**
   - Create `src/components/dashboard/storefront/preview-frame.tsx` with iframe loading `/store/[slug]?preview=true`
   - Implement postMessage communication: editor → preview for config updates
   - Add message listener in `src/app/store/[slug]/page.tsx` to receive config changes and update rendered sections without reload
   - Debounce config updates (300ms) to avoid excessive re-renders
   - Handle iframe loading state with skeleton loader

5. **Implement Viewport Switching**
   - Add `ViewportMode` state in editor store ('desktop' | 'tablet' | 'mobile')
   - Create toolbar button group with Lucide icons (Monitor, Tablet, Smartphone)
   - Apply responsive width to iframe container: desktop 100%, tablet 768px, mobile 375px
   - Center-align narrower viewports with CSS transforms
   - Persist viewport mode in localStorage

6. **Add Drag-and-Drop Section Reordering**
   - Integrate @dnd-kit in sidebar sections list (e.g., Template section in `appearance-editor.tsx`)
   - Wrap section cards with `<SortableContext>` and `<DndContext>`
   - Add drag handle visuals (Lucide `GripVertical` icon) on hover
   - Update section order in zustand store on `onDragEnd`
   - Apply same pattern to banner/badge/testimonial arrays in child editors

7. **Upgrade Color Picker UX**
   - Replace native `<input type="color">` in `theme-selector.tsx:220-229` with `<HexColorPicker>` from react-colorful
   - Add color palette presets (brand colors, suggested schemes)
   - Show color preview swatch next to hex input
   - Apply same upgrade to all color inputs across child editors

8. **Implement Autosave**
   - Add `useDebouncedEffect` hook that watches zustand store config changes
   - Debounce 2 seconds after last edit, then auto-save via `saveConfig()` action
   - Show "Saving..." indicator in toolbar when save is pending
   - Display "Saved" checkmark on success, "Save failed" error toast on failure
   - Preserve manual save button for explicit user control

9. **Add Keyboard Shortcuts**
   - Implement keyboard listener in editor: `Ctrl+Z` (undo), `Ctrl+Shift+Z` (redo), `Ctrl+S` (save)
   - Show shortcuts in tooltip for toolbar buttons (Tooltip component from shadcn-ui)
   - Prevent default browser behavior for `Ctrl+S`
   - Add `Escape` to close dialogs/drawers

10. **Refactor Child Editors for Store Integration**
    - Update all 9 child components (`theme-selector.tsx`, `hero-editor.tsx`, etc.) to use zustand store instead of `onXxxChange` callbacks
    - Replace local `updateXxx` helpers with direct store actions
    - Add `React.memo` to prevent unnecessary re-renders
    - Ensure each editor subscribes only to its slice of config (`useEditorStore(state => state.config.hero)`)

11. **Add Inspector Mode (Click-to-Edit)**
    - Add `inspector` toggle state in editor store
    - When enabled, inject CSS outline highlighting to iframe sections on hover
    - Detect clicks in iframe via postMessage, send section ID back to editor
    - Auto-navigate sidebar to clicked section's settings panel
    - Show "Inspector Mode" badge in toolbar when active

12. **Polish & Testing**
    - Test all workflows: section add/remove, drag-and-drop, undo/redo, autosave, viewport switching
    - Verify preview reflects changes in < 300ms
    - Check keyboard navigation and screen reader announcements
    - Test on Chrome, Firefox, Safari (iframe + postMessage compatibility)
    - Add error boundaries for iframe loading failures

**Verification**

- Visual comparison screenshots (before/after) showing Shopify-like layout achieved
- Manual testing checklist:
  - [ ] Split-pane resizable with settings + preview
  - [ ] Viewport switcher works (desktop/tablet/mobile)
  - [ ] Drag-and-drop reorders sections in preview instantly
  - [ ] Undo/Redo restore previous states (Ctrl+Z/Ctrl+Shift+Z)
  - [ ] Autosave triggers within 2 seconds of last edit
  - [ ] Color picker shows HSL/RGB values and palette
  - [ ] Inspector mode highlights sections on hover
  - [ ] Keyboard shortcuts work (Ctrl+S saves)
- Performance testing: Preview update latency < 300ms (measure with browser DevTools Performance panel)
- Accessibility audit: Run axe-core on editor, verify WCAG AA compliance
- Run `npm run type-check` and `npm run lint` to ensure zero errors after refactoring

**Decisions**

- **Choice: Iframe-based preview over Component-based**: Iframe isolates preview from editor styles, matches production environment exactly, enables click-to-edit inspector. Component-based would be faster but less accurate.
  
- **Choice: Zustand over Redux**: Zustand is already installed (5.0.9), simpler API, better TypeScript inference, smaller bundle size. Redux would add unnecessary complexity for this use case.

- **Choice: react-resizable-panels over custom CSS Grid**: Provides smooth resize animations, state persistence, touch support, and accessibility features out-of-box. CSS Grid would require custom drag logic.

- **Choice: Phased rollout over big-bang**: Deliver P0 (preview + state) in week 1-2, P1 (DnD + undo) in week 3, P2 (polish) in week 4. Allows early user testing and iterative feedback. Big-bang risks delayed value delivery.

- **Choice: Keep tab-based child editors temporarily**: Refactor only the parent layout first, then migrate child editors incrementally. Full rewrite would be high-risk. Gradual migration allows testing at each step.

---

## Implementation Timeline

### Week 1-2: Foundation (P0)
- Day 1-2: Install dependencies + setup zustand store with zundo
- Day 3-5: Refactor layout to split-pane + build preview frame component
- Day 6-10: Integrate postMessage communication + test live preview

### Week 3: Interactions (P0)
- Day 11-13: Implement drag-and-drop with @dnd-kit
- Day 14-15: Wire up undo/redo buttons to zundo temporal store

### Week 4: Polish (P1)
- Day 16-17: Viewport switching + toolbar refinement
- Day 18-19: Autosave with debounce + status indicators
- Day 20-21: Color picker upgrade + keyboard shortcuts

### Week 5: Advanced (P2)
- Day 22-23: Inspector mode (click-to-edit)
- Day 24-25: Refactor child editors for store integration
- Day 26-28: Testing, bug fixes, accessibility audit

---

## Technical Architecture Details

### Zustand Store Structure
```typescript
// src/lib/stores/appearance-editor-store.ts
import { create } from 'zustand';
import { temporal } from 'zundo';
import { persist } from 'zustand/middleware';

interface EditorState {
  config: StorefrontConfig;
  viewportMode: 'desktop' | 'tablet' | 'mobile';
  inspectorMode: boolean;
  isSaving: boolean;
  lastSaved: Date | null;
  
  // Actions
  updateConfig: (updates: Partial<StorefrontConfig>) => void;
  resetConfig: () => void;
  setViewportMode: (mode: ViewportMode) => void;
  toggleInspector: () => void;
  saveConfig: (storeId: string) => Promise<void>;
}

export const useEditorStore = create<EditorState>()(
  temporal(
    persist(
      (set, get) => ({
        config: getDefaultStorefrontConfig(),
        viewportMode: 'desktop',
        inspectorMode: false,
        isSaving: false,
        lastSaved: null,
        
        updateConfig: (updates) => set((state) => ({
          config: { ...state.config, ...updates }
        })),
        
        resetConfig: () => set({ config: getDefaultStorefrontConfig() }),
        
        setViewportMode: (mode) => set({ viewportMode: mode }),
        
        toggleInspector: () => set((state) => ({ 
          inspectorMode: !state.inspectorMode 
        })),
        
        saveConfig: async (storeId) => {
          set({ isSaving: true });
          try {
            const response = await fetch(`/api/stores/${storeId}/storefront`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(get().config),
            });
            if (!response.ok) throw new Error('Save failed');
            set({ lastSaved: new Date() });
          } catch (error) {
            console.error('Failed to save config:', error);
            throw error;
          } finally {
            set({ isSaving: false });
          }
        },
      }),
      { name: 'appearance-editor-storage' }
    ),
    { limit: 50, equality: shallow }
  )
);

// Undo/redo actions
export const { undo, redo, clear } = useEditorStore.temporal.getState();
```

### Preview Frame Component
```typescript
// src/components/dashboard/storefront/preview-frame.tsx
'use client';

import { useEffect, useRef } from 'react';
import { useEditorStore } from '@/lib/stores/appearance-editor-store';
import { Skeleton } from '@/components/ui/skeleton';

interface PreviewFrameProps {
  storeSlug: string;
}

export function PreviewFrame({ storeSlug }: PreviewFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const config = useEditorStore((state) => state.config);
  const viewportMode = useEditorStore((state) => state.viewportMode);
  const [isLoaded, setIsLoaded] = useState(false);

  // Send config updates to iframe via postMessage (debounced)
  useEffect(() => {
    if (!iframeRef.current || !isLoaded) return;
    
    const timer = setTimeout(() => {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'UPDATE_CONFIG', config },
        window.location.origin
      );
    }, 300);

    return () => clearTimeout(timer);
  }, [config, isLoaded]);

  const viewportWidths = {
    desktop: '100%',
    tablet: '768px',
    mobile: '375px',
  };

  return (
    <div className="relative h-full w-full flex items-start justify-center bg-muted p-4">
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Skeleton className="h-full w-full" />
        </div>
      )}
      <iframe
        ref={iframeRef}
        src={`/store/${storeSlug}?preview=true`}
        className="border-0 rounded-lg shadow-lg transition-all duration-300"
        style={{
          width: viewportWidths[viewportMode],
          height: '100%',
          transform: viewportMode !== 'desktop' ? 'scale(0.9)' : 'scale(1)',
        }}
        onLoad={() => setIsLoaded(true)}
        title="Store Preview"
      />
    </div>
  );
}
```

### PostMessage Listener in Storefront Page
```typescript
// Add to src/app/store/[slug]/page.tsx (client wrapper needed)
'use client';

useEffect(() => {
  const handleMessage = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    
    if (event.data.type === 'UPDATE_CONFIG') {
      setConfig(event.data.config); // Update local state
      // Re-render sections with new config
    }
  };

  window.addEventListener('message', handleMessage);
  return () => window.removeEventListener('message', handleMessage);
}, []);
```

---

## Current vs. Target Architecture Comparison

### Current Architecture (Form-Based)
```
┌─────────────────────────────────────────┐
│  Save Bar (sticky top)                  │
│  [Reset] [Save]                         │
├─────────────────────────────────────────┤
│  Horizontal Tabs                        │
│  [Theme][Hero][Sections][Banners]...    │
├─────────────────────────────────────────┤
│                                         │
│  Single Column Form Panel               │
│  ┌─────────────────────────────────┐    │
│  │  Input fields for selected tab   │    │
│  │  (no preview, no visual feedback)│    │
│  └─────────────────────────────────┘    │
│                                         │
└─────────────────────────────────────────┘
```

### Target Architecture (Shopify-Style)
```
┌─────────────────────────────────────────────────────────┐
│  Top Toolbar                                            │
│  [← Exit] [Horizon] [🟢 Live] [Sidekick] [Inspector]   │
│  [🖥️ Desktop | 📱 Mobile | 💻 Fullscreen]               │
│  [⟲ Undo] [⟳ Redo] [Save]                              │
├──────────┬──────────────────────────────────────────────┤
│ Sidebar  │        Live Preview (iframe)                 │
│ 40%      │        60%                                    │
│──────────│                                              │
│ 📑 Sections│  ┌──────────────────────────────────────┐  │
│ ⚙️ Settings│  │  Actual storefront renders here      │  │
│          │  │  with real-time updates                 │  │
│ Header   │  │                                        │  │
│ - Announcement│  │  Viewport switches between         │  │
│ - Header │  │  Desktop / Tablet / Mobile            │  │
│          │  │                                        │  │
│ Template │  │  Inspector mode allows                │  │
│ - Hero   │  │  click-to-select sections             │  │
│ - Featured│  │                                        │  │
│ [+ Add]  │  └──────────────────────────────────────┘  │
│          │                                            │
│ Footer   │                                            │
│ - Footer │                                            │
│          │                                            │
│ [Settings│                                            │
│  Panel]  │                                            │
└──────────┴──────────────────────────────────────────────┘
```

---

## Dependencies Audit

### Already Installed (Ready to Use)
- ✅ `@dnd-kit/core@6.3.1` - Drag-and-drop foundation
- ✅ `@dnd-kit/sortable@10.0.0` - Sortable lists
- ✅ `@dnd-kit/utilities@3.2.2` - DnD helpers
- ✅ `@dnd-kit/modifiers@9.0.0` - Drag constraints
- ✅ `zustand@5.0.9` - State management

### To Be Installed
- ❌ `zundo` - Undo/redo middleware for zustand
- ❌ `react-resizable-panels` - Split-pane layout
- ❌ `react-colorful` - Advanced color picker

### Installation Command
```bash
npm install zundo react-resizable-panels react-colorful
```

---

## Risk Mitigation

### Risks & Mitigation Strategies

1. **Risk**: Iframe CORS/CSP issues blocking preview
   - **Mitigation**: Storefront and editor are same-origin; add `?preview=true` param to bypass auth if needed

2. **Risk**: PostMessage communication lag causing UX issues
   - **Mitigation**: 300ms debounce + loading indicators + optimistic UI updates

3. **Risk**: Zustand migration breaking existing functionality
   - **Mitigation**: Phased rollout; keep callback props during transition; comprehensive testing

4. **Risk**: Performance degradation with large configs
   - **Mitigation**: Memoize child components; use shallow equality checks; limit undo history to 50 states

5. **Risk**: Browser compatibility issues (especially Safari iframe handling)
   - **Mitigation**: Cross-browser testing in verification phase; polyfills if needed

---

## Success Metrics

### Quantitative Metrics
- Preview update latency: < 300ms (target)
- Editor load time: < 2 seconds
- Autosave trigger delay: 2 seconds after last edit
- Bundle size increase: < 150KB (compressed)
- Lighthouse performance score: > 90

### Qualitative Metrics
- User can customize storefront without opening separate tab
- Drag-and-drop feels natural and responsive
- Undo/redo works intuitively (muscle memory Ctrl+Z)
- Mobile preview accurately represents mobile storefront
- Inspector mode eliminates guesswork in section selection

---

## Future Enhancements (Out of Scope)

These features are documented for future consideration but NOT included in this plan:

1. **AI Copilot**: Generate section configurations from natural language prompts
2. **Collaborative Editing**: WebSocket-based real-time multi-user editing with conflict resolution
3. **Version History**: Database-backed config snapshots with restore/rollback UI
4. **Section Templates Library**: Marketplace of pre-designed section layouts
5. **A/B Testing**: Create variant configurations and track performance metrics
6. **Custom CSS Editor**: Monaco-based editor for advanced styling
7. **Theme Inheritance**: Parent-child theme relationships with override management

---

## References

- **Existing Documentation**: `docs/SHOPIFY_VS_STORMCOM_UI_REVIEW.md` - Detailed Shopify UI analysis
- **Current Editor**: `src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx`
- **Storefront Renderer**: `src/app/store/[slug]/page.tsx`
- **Config Types**: `src/lib/storefront/types.ts`
- **API Endpoint**: `src/app/api/stores/[id]/storefront/route.ts`
