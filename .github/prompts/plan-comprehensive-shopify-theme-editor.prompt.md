---
description: "Comprehensive plan to transform StormCom's appearance editor into Shopify-inspired live preview theme editor with drag-and-drop, undo/redo, and real-time updates"
name: "shopify-theme-editor-plan"
agent: "agent"
model: "Claude Opus 4.6"
tools:
  - "edit"
  - "search"
  - "execute"
  - "search/changes"
  - "web/fetch"
argument-hint: "Execute comprehensive Shopify-style theme editor implementation"
handoffs:
  - label: "Start Implementation"
    agent: "edit"
    prompt: "Begin implementing Phase 0 (dependencies and store setup) from the comprehensive theme editor plan"
    send: false
---

# Comprehensive Plan: Shopify-Inspired Theme Editor for StormCom

**Version**: 2.0 (Consolidated)  
**Last Updated**: February 7, 2026  
**Target**: Next.js 16.0.3 + React 19.2 + TypeScript 5 + shadcn/ui + Tailwind v4  
**Scope**: Transform StormCom's tab-based appearance editor into a production-grade, Shopify-style visual theme editor

---

## Executive Summary

This comprehensive plan consolidates insights from 4 separate planning documents, extensive Shopify UI/UX research (25+ screenshots and analyses), and cross-validation with the current StormCom codebase to deliver a **unified roadmap** for implementing a Shopify-level theme editing experience.

### What We're Building

Transform the current form-based appearance editor (`src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx`) into:

1. **Split-pane visual editor** with live iframe preview (60%) and settings sidebar (40%)
2. **Hierarchical navigation** with drill-down (Sections → Section Settings → Block Settings)
3. **Drag-and-drop reordering** for sections, blocks, and items using @dnd-kit
4. **Undo/redo system** with temporal state management (zustand + zundo)
5. **Real-time preview updates** via postMessage bridge with 300ms debouncing
6. **Device viewport switching** (Desktop/Tablet/Mobile)
7. **Autosave with draft/publish workflow**
8. **Enhanced design controls** (advanced color picker, typography system, section templates)
9. **Block-based editing** (sections contain reorderable blocks with per-block settings)
10. **Inspector mode** (click-to-edit: select sections in preview to open settings)

### Current State Analysis

**Existing Capabilities** ✅:
- 9 section editors (Theme, Hero, Sections, Banners, Badges, Testimonials, Social Proof, Newsletter, Footer)
- Typed `StorefrontConfig` system in `src/lib/storefront/types.ts`
- 6 theme templates in `src/lib/storefront/theme-templates.ts`
- API endpoints for saving config (`/api/stores/[id]/storefront`)
- shadcn/ui components (Dialog, Tabs, Input, Select, Switch, etc.)
- @dnd-kit packages already installed (used in `data-table.tsx` and `image-upload.tsx`)
- zustand@5.0.9 installed (currently used only in `cart-store.ts`)

**Critical Gaps** ❌:
- No live preview (users must open store in separate tab)
- No drag-and-drop section reordering
- No undo/redo history
- No autosave (manual save only)
- No device viewport switching
- Basic color picker (`<input type="color">`)
- No split-pane layout
- No block-level editing (flat section structure)
- No inspector mode

**Missing Dependencies** 📦:
- `zundo` (undo/redo middleware for zustand)
- `react-resizable-panels` (split-pane component)
- `react-colorful` (advanced color picker)
- shadcn `resizable` component

---

## Architecture Overview

### Target Architecture (Shopify-Style)

```
┌─────────────────────────────────────────────────────────────────────┐
│  Editor Toolbar                                                     │
│  [← Exit] [Theme Name] [Status: Live] [Inspector] [Viewport: 🖥️]  │
│  [⟲ Undo] [⟳ Redo] [Save Draft] [Publish]                         │
├──────────────┬──────────────────────────────────────┬───────────────┤
│  Sidebar     │        Preview Pane (Iframe)         │  Quick Panel  │
│  (360px)     │        (flex-1)                      │  (Optional)   │
│──────────────│                                      │───────────────│
│              │  ┌────────────────────────────────┐  │               │
│ 📑 Sections  │  │  Live Storefront Render        │  │  Recent      │
│ ├─ Header    │  │  (Real-time updates)           │  │  Changes     │
│ │  └ Logo    │  │                                │  │               │
│ ├─ Template  │  │  Viewport: 375px / 768px /    │  │  Shortcuts   │
│ │  ├ Hero    │  │            1280px              │  │  (Ctrl+Z/Y)  │
│ │  ├ Featured│  │                                │  │               │
│ │  ├ Trust   │  │  Inspector: Click sections    │  │               │
│ │  └ News    │  │  to highlight & open settings │  │               │
│ ├─ Footer    │  │                                │  │               │
│ │  └ Links   │  └────────────────────────────────┘  │               │
│              │                                      │               │
│ [+ Add]      │  [Desktop 🖥️] [Tablet 📱] [Mobile] │               │
│              │                                      │               │
│──────────────│ Settings Panel (Opens on Selection) │───────────────│
│ When section │ ┌────────────────────────────────┐  │               │
│ selected:    │ │ ← Back to Sections             │  │               │
│              │ │                                │  │               │
│ 🎨 Hero      │ │ Hero Section Settings          │  │               │
│ Settings     │ │ ├ Title: [input]              │  │               │
│              │ │ ├ Subtitle: [input]           │  │               │
│              │ │ ├ Background: [color picker]  │  │               │
│              │ │ └ Blocks:                     │  │               │
│              │ │   ├ ☰ Button (enabled)       │  │               │
│              │ │   ├ ☰ Image (enabled)        │  │               │
│              │ │   └ [+ Add Block]             │  │               │
│              │ └────────────────────────────────┘  │               │
└──────────────┴──────────────────────────────────────┴───────────────┘
```

### Data Model Evolution

**Current Model** (Flat Sections):
```typescript
interface StorefrontConfig {
  version: number;
  theme: ThemeSettings;
  hero: HeroSection;
  categories: CategoriesSection;
  // ... 7 more sections
}
```

**Target Model** (Block-Based):
```typescript
interface StorefrontConfig {
  version: number;
  sectionOrder: string[]; // ['hero', 'featuredProducts', 'testimonials']
  sections: {
    [key: string]: {
      id: string;
      type: SectionType;
      enabled: boolean;
      settings: Record<string, any>;
      blocks: Block[];
    };
  };
  globalSettings: {
    theme: ThemeSettings;
    colorSchemes: ColorScheme[];
    typography: TypographySettings;
  };
}

interface Block {
  id: string;
  type: string;
  settings: Record<string, any>;
  enabled?: boolean;
}

interface ColorScheme {
  id: string;
  name: string;
  colors: {
    background: string;
    foreground: string;
    primary: string;
    secondary: string;
    accent: string;
  };
}
```

---

## Implementation Roadmap

### Phase 0: Dependencies & Foundation (Priority: P0 | 1-2 days)

**Goal**: Install missing packages and establish zustand store foundation.

#### Step 0.1: Install Missing Packages

```bash
# Install undo/redo middleware
npm install zundo

# Install split-pane component
npm install react-resizable-panels

# Install advanced color picker
npm install react-colorful

# Add shadcn resizable component
npx shadcn@latest add resizable
```

**Verification**:
- [ ] All packages appear in `package.json`
- [ ] No version conflicts
- [ ] `npm run type-check` passes

#### Step 0.2: Create Zustand Store with Undo/Redo

**File**: `src/lib/stores/appearance-editor-store.ts`

```typescript
import { create } from 'zustand';
import { temporal } from 'zundo';
import type { StorefrontConfig } from '@/lib/storefront/types';

interface EditorState {
  // State
  config: StorefrontConfig;
  selectedSection: string | null;
  viewportMode: 'desktop' | 'tablet' | 'mobile';
  inspectorMode: boolean;
  isDirty: boolean;
  isSaving: boolean;
  lastSaved: Date | null;
  
  // Actions
  updateConfig: (updates: Partial<StorefrontConfig>) => void;
  updateSection: (sectionId: string, updates: any) => void;
  setSelectedSection: (sectionId: string | null) => void;
  setViewportMode: (mode: 'desktop' | 'tablet' | 'mobile') => void;
  toggleInspector: () => void;
  resetConfig: (config: StorefrontConfig) => void;
  saveConfig: (storeId: string) => Promise<void>;
}

export const useEditorStore = create<EditorState>()(
  temporal(
    (set, get) => ({
      // Initial state
      config: {} as StorefrontConfig,
      selectedSection: null,
      viewportMode: 'desktop',
      inspectorMode: false,
      isDirty: false,
      isSaving: false,
      lastSaved: null,
      
      // Actions
      updateConfig: (updates) => 
        set((state) => ({
          config: { ...state.config, ...updates },
          isDirty: true
        })),
      
      updateSection: (sectionId, updates) =>
        set((state) => ({
          config: {
            ...state.config,
            sections: {
              ...state.config.sections,
              [sectionId]: { ...state.config.sections?.[sectionId], ...updates }
            }
          },
          isDirty: true
        })),
      
      setSelectedSection: (sectionId) => 
        set({ selectedSection: sectionId }),
      
      setViewportMode: (mode) => 
        set({ viewportMode: mode }),
      
      toggleInspector: () => 
        set((state) => ({ inspectorMode: !state.inspectorMode })),
      
      resetConfig: (config) => 
        set({ config, isDirty: false }),
      
      saveConfig: async (storeId) => {
        set({ isSaving: true });
        try {
          const response = await fetch(`/api/stores/${storeId}/storefront`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(get().config),
          });
          if (!response.ok) throw new Error('Save failed');
          set({ isDirty: false, lastSaved: new Date() });
        } catch (error) {
          console.error('Failed to save config:', error);
          throw error;
        } finally {
          set({ isSaving: false });
        }
      },
    }),
    { limit: 50 }
  )
);

// Undo/redo actions
export const { undo, redo, clear } = useEditorStore.temporal.getState();
```

**Verification**:
- [ ] Store compiles without errors
- [ ] Undo/redo methods are accessible
- [ ] `npm run type-check` passes

#### Step 0.3: Create Editor Context Provider

**File**: `src/components/dashboard/storefront/editor/appearance-editor-context.tsx`

```typescript
'use client';

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useEditorStore } from '@/lib/stores/appearance-editor-store';
import type { StorefrontConfig } from '@/lib/storefront/types';

interface EditorContextValue {
  config: StorefrontConfig;
  selectedSection: string | null;
  viewportMode: 'desktop' | 'tablet' | 'mobile';
  inspectorMode: boolean;
  isDirty: boolean;
  isSaving: boolean;
  updateConfig: (updates: Partial<StorefrontConfig>) => void;
  updateSection: (sectionId: string, updates: any) => void;
  selectSection: (sectionId: string | null) => void;
  setViewportMode: (mode: 'desktop' | 'tablet' | 'mobile') => void;
  toggleInspector: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  save: () => Promise<void>;
}

const EditorContext = createContext<EditorContextValue | null>(null);

export function useAppearanceEditor() {
  const context = useContext(EditorContext);
  if (!context) {
    throw new Error('useAppearanceEditor must be used within AppearanceEditorProvider');
  }
  return context;
}

interface AppearanceEditorProviderProps {
  children: ReactNode;
  storeId: string;
  initialConfig: StorefrontConfig;
}

export function AppearanceEditorProvider({
  children,
  storeId,
  initialConfig
}: AppearanceEditorProviderProps) {
  const store = useEditorStore();
  
  // Initialize on mount
  useEffect(() => {
    store.resetConfig(initialConfig);
  }, [store, initialConfig]);
  
  // Use store selectors for reactive updates
  const canUndo = useEditorStore((state) => state.temporal?.canUndo() ?? false);
  const canRedo = useEditorStore((state) => state.temporal?.canRedo() ?? false);
  
  const contextValue: EditorContextValue = {
    config: store.config,
    selectedSection: store.selectedSection,
    viewportMode: store.viewportMode,
    inspectorMode: store.inspectorMode,
    isDirty: store.isDirty,
    isSaving: store.isSaving,
    updateConfig: store.updateConfig,
    updateSection: store.updateSection,
    selectSection: store.setSelectedSection,
    setViewportMode: store.setViewportMode,
    toggleInspector: store.toggleInspector,
    undo: useEditorStore.temporal.getState().undo,
    redo: useEditorStore.temporal.getState().redo,
    canUndo,
    canRedo,
    save: () => store.saveConfig(storeId),
  };
  
  return (
    <EditorContext.Provider value={contextValue}>
      {children}
    </EditorContext.Provider>
  );
}
```

---

### Phase 1: Split-Pane Layout & Live Preview (Priority: P0 | 2-3 days)

**Goal**: Replace tab-based layout with split-pane editor + live iframe preview.

#### Step 1.1: Create Editor Layout Component

**File**: `src/components/dashboard/storefront/editor/editor-layout.tsx`

```typescript
'use client';

import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { EditorSidebar } from './editor-sidebar';
import { PreviewPane } from './preview-pane';
import { EditorToolbar } from './editor-toolbar';

interface EditorLayoutProps {
  storeSlug: string;
}

export function EditorLayout({ storeSlug }: EditorLayoutProps) {
  return (
    <div className="flex flex-col h-screen">
      <EditorToolbar />
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={40} minSize={25} maxSize={50}>
          <EditorSidebar />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={60}>
          <PreviewPane storeSlug={storeSlug} />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
```

#### Step 1.2: Create Preview Pane with Iframe

**File**: `src/components/dashboard/storefront/editor/preview-pane.tsx`

```typescript
'use client';

import { useEffect, useRef, useState } from 'react';
import { useAppearanceEditor } from './appearance-editor-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Monitor, Tablet, Smartphone } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

interface PreviewPaneProps {
  storeSlug: string;
}

export function PreviewPane({ storeSlug }: PreviewPaneProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { config, viewportMode, selectSection, setViewportMode } = useAppearanceEditor();
  const [isLoaded, setIsLoaded] = useState(false);

  // Send config updates to iframe (debounced)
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
  
  // Send inspector mode updates to iframe
  const { inspectorMode } = useAppearanceEditor();
  useEffect(() => {
    if (!iframeRef.current || !isLoaded) return;
    
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'SET_INSPECTOR_MODE', enabled: inspectorMode },
      window.location.origin
    );
  }, [inspectorMode, isLoaded]);
  
  // Listen for section selection from preview
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data.type === 'SELECT_SECTION') {
        selectSection(event.data.sectionId);
      }
    };
    
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [selectSection]);

  const viewportWidths = {
    desktop: '100%',
    tablet: '768px',
    mobile: '375px',
  };

  return (
    <div className="relative h-full w-full flex flex-col bg-muted">
      <div className="flex items-center justify-center gap-2 p-2 border-b">
        <ToggleGroup 
          type="single" 
          value={viewportMode}
          onValueChange={(value) => {
            if (value) setViewportMode(value as 'desktop' | 'tablet' | 'mobile');
          }}
        >
          <ToggleGroupItem value="desktop" aria-label="Desktop view">
            <Monitor className="h-4 w-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="tablet" aria-label="Tablet view">
            <Tablet className="h-4 w-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="mobile" aria-label="Mobile view">
            <Smartphone className="h-4 w-4" />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      
      <div className="flex-1 flex items-start justify-center p-4 overflow-auto">
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Skeleton className="h-full w-full" />
          </div>
        )}
        <iframe
          ref={iframeRef}
          src={`/store/${storeSlug}?preview=true`}
          className="border-0 rounded-lg shadow-lg transition-all duration-300 bg-white"
          style={{
            width: viewportWidths[viewportMode],
            height: '100%',
            minHeight: '600px',
          }}
          onLoad={() => setIsLoaded(true)}
          title="Store Preview"
        />
      </div>
    </div>
  );
}
```

#### Step 1.3: Create Editor Toolbar

**File**: `src/components/dashboard/storefront/editor/editor-toolbar.tsx`

```typescript
'use client';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAppearanceEditor } from './appearance-editor-context';
import { Undo2, Redo2, Save, ArrowLeft, Eye, EyeOff } from 'lucide-react';

export function EditorToolbar() {
  const {
    isDirty,
    isSaving,
    canUndo,
    canRedo,
    inspectorMode,
    undo,
    redo,
    save,
    toggleInspector
  } = useAppearanceEditor();

  return (
    <div className="flex items-center justify-between px-4 py-2 border-b bg-background">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Exit
        </Button>
        <div className="text-sm font-medium">Theme Editor</div>
        <Badge variant={isDirty ? "secondary" : "default"}>
          {isDirty ? 'Unsaved changes' : 'Saved'}
        </Badge>
      </div>
      
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleInspector}
          title="Inspector Mode"
        >
          {inspectorMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </Button>
        <Button
          variant="default"
          size="sm"
          onClick={save}
          disabled={!isDirty || isSaving}
        >
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </div>
  );
}
```

#### Step 1.4: Add PostMessage Listener to Storefront

**File**: `src/app/store/[slug]/preview-script.tsx` (new client component)

```typescript
'use client';

import { useEffect, useState } from 'react';
import type { StorefrontConfig } from '@/lib/storefront/types';

interface PreviewScriptProps {
  initialConfig: StorefrontConfig;
  onConfigUpdate: (config: StorefrontConfig) => void;
}

export function PreviewScript({ initialConfig, onConfigUpdate }: PreviewScriptProps) {
  const [config, setConfig] = useState(initialConfig);
  const [inspectorMode, setInspectorMode] = useState(false);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      
      if (event.data.type === 'UPDATE_CONFIG') {
        setConfig(event.data.config);
        onConfigUpdate(event.data.config);
        // Apply CSS variable updates
        applyThemeVariables(event.data.config.theme);
      }
      
      if (event.data.type === 'SET_INSPECTOR_MODE') {
        setInspectorMode(event.data.enabled);
      }
    };
    
    // Send section selection on click (only when inspector mode is active)
    const handleClick = (e: MouseEvent) => {
      if (!inspectorMode) return;
      
      const section = (e.target as HTMLElement).closest('[data-section-id]');
      if (section && window.parent !== window) {
        e.preventDefault();
        e.stopPropagation();
        window.parent.postMessage({
          type: 'SELECT_SECTION',
          sectionId: section.getAttribute('data-section-id')
        }, window.location.origin);
      }
    };

    window.addEventListener('message', handleMessage);
    document.addEventListener('click', handleClick, true);
    
    return () => {
      window.removeEventListener('message', handleMessage);
      document.removeEventListener('click', handleClick, true);
    };
  }, [inspectorMode, onConfigUpdate]);
  
  return null;
}

function applyThemeVariables(theme: StorefrontConfig['theme']) {
  const root = document.documentElement;
  root.style.setProperty('--primary', theme.colors.primary);
  root.style.setProperty('--secondary', theme.colors.secondary);
  // ... apply all theme variables
}
```

**Modify**: `src/app/store/[slug]/page.tsx` to include preview script:

```typescript
'use client';

import { useState } from 'react';
import { PreviewScript } from './preview-script';
import { StorefrontRenderer } from '@/components/storefront/renderer';
import type { StorefrontConfig } from '@/lib/storefront/types';

interface StorePageProps {
  params: { slug: string };
  searchParams: { preview?: string };
  initialConfig: StorefrontConfig;
}

export default function StorePage({ params, searchParams, initialConfig }: StorePageProps) {
  const isPreview = searchParams.preview === 'true';
  const [config, setConfig] = useState(initialConfig);
  
  return (
    <>
      {isPreview && <PreviewScript initialConfig={initialConfig} onConfigUpdate={setConfig} />}
      <StorefrontRenderer config={config} />
    </>
  );
}
```

---

### Phase 2: Hierarchical Sidebar & Drag-and-Drop (Priority: P0 | 2-3 days)

**Goal**: Replace horizontal tabs with vertical drill-down navigation + section reordering.

#### Step 2.1: Add `sectionOrder` to StorefrontConfig

**File**: `src/lib/storefront/types.ts`

```typescript
export interface StorefrontConfig {
  version: number;
  sectionOrder: string[]; // NEW: ordered array of section IDs
  theme: ThemeSettings;
  hero: HeroSection & { enabled?: boolean };
  categories: CategoriesSection & { enabled?: boolean };
  featuredProducts: FeaturedProductsSection & { enabled?: boolean };
  // ... add `enabled?: boolean` to all sections
}
```

**File**: `src/lib/storefront/defaults.ts`

```typescript
export const DEFAULT_SECTION_ORDER = [
  'hero',
  'trustBadges',
  'categories',
  'featuredProducts',
  'testimonials',
  'brands',
  'newsletter',
  'discountBanners'
];

export function getDefaultStorefrontConfig(storeName: string): StorefrontConfig {
  return {
    version: 1,
    sectionOrder: DEFAULT_SECTION_ORDER,
    // ... existing defaults
  };
}
```

#### Step 2.2: Create Section Sidebar with Drag-and-Drop

**File**: `src/components/dashboard/storefront/editor/editor-sidebar.tsx`

```typescript
'use client';

import { useState } from 'react';
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { SortableSection } from './sortable-section';
import { useAppearanceEditor } from './appearance-editor-context';
import { Button } from '@/components/ui/button';
import { Plus, Settings } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

export function EditorSidebar() {
  const { config, selectedSection, updateConfig, selectSection } = useAppearanceEditor();
  const [view, setView] = useState<'sections' | 'settings'>('sections');
  
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    
    const oldIndex = config.sectionOrder.indexOf(active.id as string);
    const newIndex = config.sectionOrder.indexOf(over.id as string);
    
    const newOrder = arrayMove(config.sectionOrder, oldIndex, newIndex);
    updateConfig({ sectionOrder: newOrder });
  };
  
  const sectionLabels: Record<string, string> = {
    hero: 'Hero Section',
    trustBadges: 'Trust Badges',
    categories: 'Product Categories',
    featuredProducts: 'Featured Products',
    testimonials: 'Testimonials',
    brands: 'Brand Logos',
    newsletter: 'Newsletter Signup',
    discountBanners: 'Discount Banners'
  };

  return (
    <div className="flex flex-col h-full border-r bg-background">
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex gap-2">
          <Button
            variant={view === 'sections' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setView('sections')}
          >
            Sections
          </Button>
          <Button
            variant={view === 'settings' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setView('settings')}
          >
            <Settings className="h-4 w-4 mr-2" />
            Theme
          </Button>
        </div>
      </div>
      
      <ScrollArea className="flex-1">
        {view === 'sections' && (
          <div className="p-4 space-y-2">
            <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={config.sectionOrder} strategy={verticalListSortingStrategy}>
                {config.sectionOrder.map((sectionId) => (
                  <SortableSection
                    key={sectionId}
                    id={sectionId}
                    label={sectionLabels[sectionId]}
                    enabled={config[sectionId]?.enabled ?? true}
                    isSelected={selectedSection === sectionId}
                    onSelect={() => selectSection(sectionId)}
                    onToggle={(enabled) => updateConfig({
                      [sectionId]: { ...config[sectionId], enabled }
                    })}
                  />
                ))}
              </SortableContext>
            </DndContext>
            <Button variant="outline" className="w-full" size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Section
            </Button>
          </div>
        )}
        
        {view === 'settings' && (
          <div className="p-4">
            {/* Theme settings panel */}
            <ThemeSettingsPanel />
          </div>
        )}
      </ScrollArea>
      
      {selectedSection && (
        <div className="border-t p-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => selectSection(null)}
          >
            ← Back to Sections
          </Button>
        </div>
      )}
    </div>
  );
}
```

#### Step 2.3: Create Sortable Section Component

**File**: `src/components/dashboard/storefront/editor/sortable-section.tsx`

```typescript
'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Eye, EyeOff, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

interface SortableSectionProps {
  id: string;
  label: string;
  enabled: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onToggle: (enabled: boolean) => void;
}

export function SortableSection({
  id,
  label,
  enabled,
  isSelected,
  onSelect,
  onToggle
}: SortableSectionProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });
  
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-accent",
        isSelected && "bg-accent border-primary",
        isDragging && "opacity-50"
      )}
      onClick={onSelect}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-1"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </button>
      
      <span className="flex-1 font-medium text-sm">{label}</span>
      
      <Switch
        checked={enabled}
        onCheckedChange={onToggle}
        onClick={(e) => e.stopPropagation()}
        aria-label={`Toggle ${label}`}
      />
      
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6"
        onClick={(e) => {
          e.stopPropagation();
          // Open section actions menu
        }}
      >
        <MoreVertical className="h-4 w-4" />
      </Button>
    </div>
  );
}
```

---

### Phase 3: Block-Level Editing (Priority: P1 | 2-3 days)

**Goal**: Add nested block structure to sections for granular control.

#### Step 3.1: Update Schema to Support Blocks

**File**: `src/lib/storefront/types.ts`

```typescript
export interface Block {
  id: string;
  type: string;
  settings: Record<string, any>;
  enabled?: boolean;
}

export interface HeroSection {
  enabled?: boolean;
  blocks: Block[]; // NEW: blocks array
  // Keep existing fields for backward compatibility
  title: string;
  subtitle: string;
  // ...
}
```

#### Step 3.2: Create Block List Component

**File**: `src/components/dashboard/storefront/editor/block-list.tsx`

```typescript
'use client';

import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { SortableBlock } from './sortable-block';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

interface BlockListProps {
  blocks: Block[];
  onReorder: (newBlocks: Block[]) => void;
  onBlockUpdate: (blockId: string, updates: Partial<Block>) => void;
  onBlockRemove: (blockId: string) => void;
}

export function BlockList({
  blocks,
  onReorder,
  onBlockUpdate,
  onBlockRemove
}: BlockListProps) {
  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    
    const oldIndex = blocks.findIndex(b => b.id === active.id);
    const newIndex = blocks.findIndex(b => b.id === over.id);
    onReorder(arrayMove(blocks, oldIndex, newIndex));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Blocks</h3>
        <Button variant="outline" size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Block
        </Button>
      </div>
      
      <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
          {blocks.map((block) => (
            <SortableBlock
              key={block.id}
              block={block}
              onUpdate={(updates) => onBlockUpdate(block.id, updates)}
              onRemove={() => onBlockRemove(block.id)}
            />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  );
}
```

---

### Phase 4: Enhanced Design Controls (Priority: P1 | 2-3 days)

**Goal**: Upgrade color picker, add color schemes, enhance typography.

#### Step 4.1: Create Advanced Color Picker

**File**: `src/components/dashboard/storefront/editor/color-picker.tsx`

```typescript
'use client';

import { useState } from 'react';
import { HexColorPicker } from 'react-colorful';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  presets?: string[];
}

export function ColorPicker({ value, onChange, presets }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const defaultPresets = [
    '#ef4444', '#f97316', '#f59e0b', '#eab308',
    '#84cc16', '#22c55e', '#10b981', '#14b8a6',
    '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
    '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
  ];

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start text-left font-normal"
        >
          <div
            className="w-6 h-6 rounded border mr-2"
            style={{ backgroundColor: value }}
          />
          {value}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3">
        <div className="space-y-3">
          <HexColorPicker color={value} onChange={onChange} />
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="#000000"
          />
          <div className="grid grid-cols-8 gap-1">
            {(presets || defaultPresets).map((preset) => (
              <button
                key={preset}
                className="w-6 h-6 rounded border hover:scale-110 transition-transform"
                style={{ backgroundColor: preset }}
                onClick={() => onChange(preset)}
              />
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
```

#### Step 4.2: Add Color Scheme System

**File**: `src/lib/storefront/types.ts`

```typescript
export interface ColorScheme {
  id: string;
  name: string;
  colors: {
    background: string;
    foreground: string;
    primary: string;
    secondary: string;
    accent: string;
    muted: string;
  };
}

export interface ThemeSettings {
  templateId: ThemeTemplateId;
  colors: ThemeColors;
  typography: TypographySettings;
  colorSchemes: ColorScheme[]; // NEW
  activeScheme?: string; // NEW
  // ... existing fields
}
```

**File**: `src/lib/storefront/defaults.ts`

```typescript
export const DEFAULT_COLOR_SCHEMES: ColorScheme[] = [
  {
    id: 'light',
    name: 'Light',
    colors: {
      background: '#ffffff',
      foreground: '#0a0a0a',
      primary: '#3b82f6',
      secondary: '#64748b',
      accent: '#f97316',
      muted: '#f1f5f9',
    },
  },
  {
    id: 'dark',
    name: 'Dark',
    colors: {
      background: '#0a0a0a',
      foreground: '#fafafa',
      primary: '#60a5fa',
      secondary: '#94a3b8',
      accent: '#fb923c',
      muted: '#1e293b',
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    colors: {
      background: '#f0f9ff',
      foreground: '#0c4a6e',
      primary: '#0284c7',
      secondary: '#0ea5e9',
      accent: '#06b6d4',
      muted: '#e0f2fe',
    },
  },
];
```

#### Step 4.3: Enhance Typography System

**File**: `src/lib/storefront/types.ts`

```typescript
export interface TypographySettings {
  fontSize: 'small' | 'base' | 'large';
  fontFamily?: {
    body: string;
    heading: string;
  };
  headingScale?: {
    h1: { size: string; weight: string; lineHeight: string };
    h2: { size: string; weight: string; lineHeight: string };
    h3: { size: string; weight: string; lineHeight: string };
  };
  bodyStyles?: {
    size: string;
    weight: string;
    lineHeight: string;
  };
}
```

---

### Phase 5: Autosave & Polish (Priority: P1 | 1-2 days)

**Goal**: Implement autosave, keyboard shortcuts, and final polish.

#### Step 5.1: Add Autosave Hook

**File**: `src/hooks/use-autosave.ts`

```typescript
'use client';

import { useEffect, useRef } from 'react';

export function useAutosave(
  data: any,
  saveFunction: () => Promise<void>,
  delay = 2000
) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousDataRef = useRef(data);

  useEffect(() => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Skip if data hasn't changed (reference comparison for performance)
    if (data === previousDataRef.current) {
      return;
    }

    // Set new timeout
    timeoutRef.current = setTimeout(async () => {
      try {
        await saveFunction();
        previousDataRef.current = data;
      } catch (error) {
        console.error('Autosave failed:', error);
      }
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [data, saveFunction, delay]);
}
```
        previousDataRef.current = data;
      } catch (error) {
        console.error('Autosave failed:', error);
      }
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [data, saveFunction, delay]);
}
```

**Usage in Editor**:

```typescript
// In AppearanceEditor component
import { useAutosave } from '@/hooks/use-autosave';

export function AppearanceEditor() {
  const { config, save, isDirty } = useAppearanceEditor();
  
  // Autosave after 2 seconds of inactivity
  // Note: For better performance with large configs, consider using the store's
  // isDirty flag or a revision counter instead of passing the entire config object
  useAutosave(
    isDirty ? Date.now() : null, // Only trigger on dirty state changes
    save, 
    2000
  );
  
  return (
    // ... editor UI
  );
}
```

#### Step 5.2: Add Keyboard Shortcuts

**File**: `src/hooks/use-keyboard-shortcuts.ts`

```typescript
'use client';

import { useEffect } from 'react';

export function useKeyboardShortcuts(handlers: {
  onSave?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ctrl+S or Cmd+S
      if ((event.ctrlKey || event.metaKey) && event.key === 's') {
        event.preventDefault();
        handlers.onSave?.();
      }
      
      // Ctrl+Z or Cmd+Z
      if ((event.ctrlKey || event.metaKey) && event.key === 'z' && !event.shiftKey) {
        event.preventDefault();
        handlers.onUndo?.();
      }
      
      // Ctrl+Shift+Z or Cmd+Shift+Z or Ctrl+Y
      if (
        ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'z') ||
        (event.ctrlKey && event.key === 'y')
      ) {
        event.preventDefault();
        handlers.onRedo?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers]);
}
```

**Usage**:

```typescript
export function AppearanceEditor() {
  const { save, undo, redo } = useAppearanceEditor();
  
  useKeyboardShortcuts({
    onSave: save,
    onUndo: undo,
    onRedo: redo,
  });
  
  return (
    // ... editor UI
  );
}
```

---

## Migration Strategy

### Backward Compatibility

Ensure old configs without `sectionOrder` still work:

```typescript
// src/lib/storefront/parse.ts
export function parseStorefrontConfig(
  raw: string | null,
  storeName: string
): StorefrontConfig {
  const parsed = raw ? JSON.parse(raw) : {};
  const defaults = getDefaultStorefrontConfig(storeName);
  
  return {
    ...defaults,
    ...parsed,
    // Add sectionOrder if missing
    sectionOrder: parsed.sectionOrder || DEFAULT_SECTION_ORDER,
    // Add enabled flags if missing
    hero: { ...defaults.hero, ...parsed.hero, enabled: parsed.hero?.enabled ?? true },
    // ... repeat for all sections
  };
}
```

### Database Migration (Optional)

If you want to migrate existing production data:

```typescript
// scripts/migrate-section-order.ts
import { prisma } from '@/lib/prisma';

async function migrate() {
  const stores = await prisma.store.findMany({
    where: { storefrontConfig: { not: null } }
  });
  
  for (const store of stores) {
    const config = JSON.parse(store.storefrontConfig!);
    
    if (!config.sectionOrder) {
      config.sectionOrder = DEFAULT_SECTION_ORDER;
      
      await prisma.store.update({
        where: { id: store.id },
        data: { storefrontConfig: JSON.stringify(config) }
      });
      
      console.log(`Migrated store ${store.id}`);
    }
  }
}

migrate();
```

---

## Verification & Testing

### Manual Testing Checklist

- [ ] **Split-pane layout renders correctly**
  - [ ] Resizable panels work smoothly
  - [ ] Mobile responsive (collapses to stacked layout)
  - [ ] Panel widths persist across page refreshes

- [ ] **Live preview updates**
  - [ ] Changes reflect in iframe within 300ms
  - [ ] No flickering or visual glitches
  - [ ] Preview loads successfully on first render

- [ ] **Viewport switching**
  - [ ] Desktop (100% width) renders correctly
  - [ ] Tablet (768px) centers and scales properly
  - [ ] Mobile (375px) centers and scales properly

- [ ] **Drag-and-drop section reordering**
  - [ ] Sections can be reordered
  - [ ] Preview updates reflect new order
  - [ ] Drag handles are keyboard accessible

- [ ] **Undo/redo functionality**
  - [ ] Undo (Ctrl+Z) restores previous state
  - [ ] Redo (Ctrl+Shift+Z) restores forward state
  - [ ] History limit works (50 states)
  - [ ] Buttons enable/disable correctly

- [ ] **Autosave**
  - [ ] Autosave triggers 2 seconds after last edit
  - [ ] Status indicator shows "Saving..." and "Saved"
  - [ ] Autosave doesn't conflict with manual save

- [ ] **Keyboard shortcuts**
  - [ ] Ctrl+S saves (prevents browser save dialog)
  - [ ] Ctrl+Z undoes
  - [ ] Ctrl+Shift+Z redoes

- [ ] **Color picker**
  - [ ] Opens popover with hex color picker
  - [ ] Preset swatches work
  - [ ] Hex input synchronizes with picker
  - [ ] Changes apply to preview immediately

- [ ] **Inspector mode**
  - [ ] Clicking sections in preview opens settings
  - [ ] Sections highlight on hover in inspector mode
  - [ ] Works across all viewport sizes

- [ ] **Section visibility toggles**
  - [ ] Eye icon toggles section enabled state
  - [ ] Disabled sections don't render in preview
  - [ ] State persists across refreshes

### Automated Testing

```bash
# Type checking
npm run type-check

# Linting
npm run lint

# Build
npm run build

# Start dev server and verify
npm run dev
```

### Performance Metrics

Target performance:
- Preview update latency: < 300ms
- Initial editor load: < 2 seconds
- Drag operation FPS: > 60fps
- Bundle size increase: < 150KB gzipped

### Accessibility Audit

Use Chrome DevTools Lighthouse:
- [ ] Lighthouse accessibility score > 95
- [ ] All interactive elements keyboard accessible
- [ ] Screen reader announces state changes
- [ ] Focus indicators visible
- [ ] Color contrast meets WCAG AA

---

## File Change Summary

### New Files Created (17 files)

```
src/
  lib/
    stores/
      appearance-editor-store.ts           # Zustand store with undo/redo
  components/
    dashboard/
      storefront/
        editor/
          appearance-editor-context.tsx    # Context provider
          editor-layout.tsx                # Split-pane container
          editor-sidebar.tsx               # Section list with tabs
          editor-toolbar.tsx               # Undo/Redo/Save toolbar
          preview-pane.tsx                 # Iframe preview with viewport switcher
          sortable-section.tsx             # Draggable section card
          sortable-block.tsx               # Draggable block card
          block-list.tsx                   # Block management UI
          color-picker.tsx                 # Advanced color picker
          section-settings-panel.tsx       # Dynamic settings form
          theme-settings-panel.tsx         # Global theme controls
  app/
    store/
      [slug]/
        preview-script.tsx                 # PostMessage listener for preview
  hooks/
    use-autosave.ts                        # Autosave hook
    use-keyboard-shortcuts.ts              # Keyboard shortcuts hook
```

### Modified Files (6 files)

```
src/
  lib/
    storefront/
      types.ts                             # Add sectionOrder, blocks, colorSchemes
      defaults.ts                          # Add default section order and schemes
  app/
    dashboard/
      stores/
        [storeId]/
          appearance/
            appearance-editor.tsx          # Major refactor: use new layout
    store/
      [slug]/
        page.tsx                           # Add preview script conditionally
  app/
    api/
      stores/
        [id]/
          storefront/
            route.ts                       # Update Zod schema for new fields
```

### Configuration Updates

**package.json** (add dependencies):
```json
{
  "dependencies": {
    "zundo": "^2.2.1",
    "react-resizable-panels": "^2.1.8",
    "react-colorful": "^5.6.1"
  }
}
```

---

## Success Metrics

### Quantitative Metrics

1. **Preview Update Latency**: < 300ms (from config change to visual update)
2. **Editor Load Time**: < 2 seconds (time to interactive)
3. **Bundle Size**: < 150KB increase (gzipped)
4. **Frame Rate**: > 60fps during drag operations
5. **Autosave Trigger**: 2 seconds after last edit
6. **Undo History Depth**: 50 states

### Qualitative Metrics

1. **User can customize storefront without opening separate tab**
2. **Drag-and-drop feels natural and responsive**
3. **Undo/redo works intuitively (Ctrl+Z muscle memory)**
4. **Mobile preview accurately represents mobile storefront**
5. **Inspector mode eliminates section identification guesswork**

---

## Dependencies Checklist

Before starting implementation, verify these dependencies:

**Already Installed** ✅:
- [x] `@dnd-kit/core@6.3.1`
- [x] `@dnd-kit/sortable@10.0.0`
- [x] `@dnd-kit/utilities@3.2.2`
- [x] `zustand@5.0.9`
- [x] shadcn `toggle-group`
- [x] shadcn `command`
- [x] shadcn `dialog`
- [x] shadcn `scroll-area`

**Need to Install** ❌:
- [ ] `zundo` (undo/redo middleware)
- [ ] `react-resizable-panels` (split-pane)
- [ ] `react-colorful` (color picker)
- [ ] shadcn `resizable` component

**Installation Commands**:
```bash
npm install zundo react-resizable-panels react-colorful
npx shadcn@latest add resizable
```

---

## Risk Mitigation

### Identified Risks & Mitigations

1. **Risk**: Iframe CORS/CSP issues
   - **Mitigation**: Same-origin iframe (`/store/[slug]`); no external domains

2. **Risk**: PostMessage lag causing UX issues
   - **Mitigation**: 300ms debounce + optimistic UI updates

3. **Risk**: Zustand migration breaking existing functionality
   - **Mitigation**: Phased rollout; keep callback props during transition

4. **Risk**: Performance degradation with large configs
   - **Mitigation**: React.memo on child components; shallow equality checks

5. **Risk**: Browser compatibility (Safari iframe handling)
   - **Mitigation**: Test on Safari, Firefox, Chrome; polyfills if needed

---

## Future Enhancements (Out of Scope)

These features are documented for future consideration but **NOT** included in current scope:

1. **AI Copilot Assistant**: Generate section configs from natural language prompts
2. **Collaborative Editing**: WebSocket-based real-time multi-user editing
3. **Version History**: Database-backed snapshots with restore UI
4. **Section Marketplace**: Library of community-contributed section templates
5. **A/B Testing**: Create variant configs and track performance
6. **Custom CSS Monaco Editor**: Full IDE experience for advanced styling
7. **Theme Inheritance**: Parent-child theme relationships
8. **Mobile-specific overrides**: Different content for mobile vs desktop
9. **Dynamic source binding**: Connect fields to products/collections

---

## References & Documentation

### Internal Documentation
- `docs/SHOPIFY_VS_STORMCOM_UI_REVIEW.md` - Detailed Shopify UI analysis
- `docs/APPEARANCE_EDITOR_ANALYSIS.md` - Current editor capabilities
- `docs/PLAN_SHOPIFY_THEME_EDITOR_UPGRADE.md` - Technical architecture details
- `docs/shopify-theme-editor-ui-ux/*.png` - 25+ Shopify UI screenshots

### Current Codebase
- `src/app/dashboard/stores/[storeId]/appearance/appearance-editor.tsx` - Current editor
- `src/app/store/[slug]/page.tsx` - Storefront renderer
- `src/lib/storefront/types.ts` - Config types
- `src/lib/storefront/defaults.ts` - Default configurations
- `src/app/api/stores/[id]/storefront/route.ts` - API endpoint

### External References
- [VS Code Custom Agents](https://code.visualstudio.com/docs/copilot/customization/custom-agents)
- [VS Code Prompt Files](https://code.visualstudio.com/docs/copilot/customization/prompt-files)
- [GitHub Copilot Custom Instructions](https://docs.github.com/en/copilot/customizing-copilot/adding-custom-instructions-for-github-copilot)
- [@dnd-kit Documentation](https://docs.dndkit.com/)
- [Zustand Documentation](https://docs.pmnd.rs/zustand)
- [Zundo Documentation](https://github.com/charkour/zundo)

---

## Implementation Notes

### Phased Rollout Strategy

1. **Week 1**: Phase 0 (Dependencies) + Phase 1 (Split-pane & Preview)
   - Deliver basic split-pane layout with live preview
   - 70% of the user value

2. **Week 2**: Phase 2 (Sidebar & DnD)
   - Add hierarchical navigation and section reordering
   - 85% of the user value

3. **Week 3**: Phase 3 (Blocks) + Phase 4 (Design Controls)
   - Block-based editing + enhanced color picker
   - 95% of the user value

4. **Week 4**: Phase 5 (Polish) + Testing
   - Autosave, keyboard shortcuts, accessibility audit
   - 100% complete

### Code Review Checkpoints

Schedule code reviews after each phase:
- [ ] Phase 0: Store architecture review
- [ ] Phase 1: Layout and postMessage implementation review
- [ ] Phase 2: DnD implementation review
- [ ] Phase 3: Block system review
- [ ] Phase 4: Design controls review
- [ ] Phase 5: Final polish review

### Documentation Requirements

Update these docs as you implement:
- [ ] README.md - Update features section
- [ ] CHANGELOG.md - Document breaking changes
- [ ] API.md - Document new API endpoints (if any)
- [ ] MIGRATION.md - Guide for upgrading existing configs

---

## Appendix: Shopify Feature Parity Matrix

| Feature | Shopify | StormCom Current | StormCom Target | Priority |
|---------|---------|------------------|-----------------|----------|
| Split-pane layout | ✅ | ❌ | ✅ | P0 |
| Live preview | ✅ | ❌ | ✅ | P0 |
| Device switching | ✅ | ❌ | ✅ | P0 |
| Drag-and-drop sections | ✅ | ❌ | ✅ | P0 |
| Undo/Redo | ✅ | ❌ | ✅ | P0 |
| Autosave | ✅ | ❌ | ✅ | P1 |
| Block-based editing | ✅ | ❌ | ✅ | P1 |
| Inspector mode | ✅ | ❌ | ✅ | P1 |
| Color schemes | ✅ | ⚠️ | ✅ | P1 |
| Advanced color picker | ✅ | ⚠️ | ✅ | P1 |
| Section templates | ✅ | ⚠️ | ✅ | P2 |
| Keyboard shortcuts | ✅ | ❌ | ✅ | P2 |
| Media picker | ✅ | ⚠️ | ❌ | Future |
| Dynamic sources | ✅ | ❌ | ❌ | Future |
| AI assistant | ✅ | ❌ | ❌ | Future |
| App embeds | ✅ | ❌ | ❌ | Future |

**Legend**:
- ✅ Fully implemented
- ⚠️ Partially implemented
- ❌ Not implemented

---

## Glossary

- **Block**: A reorderable component within a section (e.g., Button, Image, Text)
- **Section**: A major storefront area (e.g., Hero, Featured Products, Newsletter)
- **Inspector Mode**: Click-to-edit feature where clicking preview elements opens their settings
- **PostMessage**: Browser API for secure iframe-parent communication
- **Temporal Middleware**: Zustand addon for time-travel state management (undo/redo)
- **Split-pane**: Resizable two-panel layout (settings | preview)
- **Viewport Mode**: Display size simulation (desktop/tablet/mobile)
- **Draft/Publish**: Two-stage workflow where changes are saved as drafts before going live

---

**End of Comprehensive Plan**

**Next Steps**: 
1. Review and approve this plan
2. Install dependencies (Phase 0)
3. Begin implementation following phased approach
4. Schedule code reviews after each phase
5. Test continuously throughout implementation
