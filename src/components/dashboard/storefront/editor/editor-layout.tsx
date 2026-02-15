'use client';

/**
 * Editor Layout
 *
 * Top-level split-pane layout for the visual theme editor.
 * - Left panel (30%): Settings sidebar with section list + drill-down editors
 * - Right panel (70%): Live iframe preview with viewport switching
 * - Top bar: Editor toolbar with undo/redo, save, inspector toggle
 *
 * Wraps everything in <AppearanceEditorProvider> for shared state.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from '@/components/ui/resizable';
import { AppearanceEditorProvider } from './appearance-editor-context';
import { EditorSidebar } from './editor-sidebar';
import { PreviewPane } from './preview-pane';
import { EditorToolbar } from './editor-toolbar';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { useAutosave } from '@/hooks/use-autosave';
import { useAppearanceEditor } from './appearance-editor-context';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import {
  EditorSkipLink,
  KeyboardShortcutsDialog,
  useEditorAnnouncer,
} from './accessibility-enhancements';
import type { StorefrontConfig } from '@/lib/storefront/types';

// ---------------------------------------------------------------------------
// Responsive layout hook – avoids synchronous setState inside effects
// ---------------------------------------------------------------------------

function useResponsiveLayout(breakpoint = 768) {
  const [state, setState] = useState(() => {
    if (typeof window === 'undefined')
      return { isMobile: false, sidebarOpen: true };
    const matches = window.matchMedia(
      `(max-width: ${breakpoint - 1}px)`,
    ).matches;
    return { isMobile: matches, sidebarOpen: !matches };
  });

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const handler = (e: MediaQueryListEvent) => {
      setState({ isMobile: e.matches, sidebarOpen: !e.matches });
    };
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [breakpoint]);

  const toggleSidebar = useCallback(() => {
    setState((prev) => ({ ...prev, sidebarOpen: !prev.sidebarOpen }));
  }, []);

  const closeSidebar = useCallback(() => {
    setState((prev) => ({ ...prev, sidebarOpen: false }));
  }, []);

  return { ...state, toggleSidebar, closeSidebar };
}

// ---------------------------------------------------------------------------
// Inner component that can use the editor context
// ---------------------------------------------------------------------------

function EditorInner({
  storeName,
  storeId,
}: {
  storeName: string;
  storeId: string;
}) {
  const { save, undo, redo, isDirty } = useAppearanceEditor();
  const { isMobile, sidebarOpen, toggleSidebar, closeSidebar } =
    useResponsiveLayout();
  const { announce, AnnouncerRegion } = useEditorAnnouncer();

  // Keyboard shortcuts: Ctrl+S, Ctrl+Z, Ctrl+Shift+Z
  useKeyboardShortcuts({
    onSave: () => {
      save();
      announce('Draft saved');
    },
    onUndo: () => {
      undo();
      announce('Undo');
    },
    onRedo: () => {
      redo();
      announce('Redo');
    },
  });

  // Autosave after 3 seconds of inactivity
  useAutosave(isDirty, save, 3000);

  // Warn before navigating away with unsaved changes
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  // ─── Mobile layout: overlay sidebar ─────────────────────────────────
  if (isMobile) {
    return (
      <div className="flex h-dvh flex-col overflow-hidden">
        <EditorSkipLink />
        <AnnouncerRegion />
        <KeyboardShortcutsDialog />
        <EditorToolbar
          storeName={storeName}
          storeId={storeId}
          onToggleSidebar={toggleSidebar}
          sidebarOpen={sidebarOpen}
        />
        <div className="relative flex-1 overflow-hidden">
          {/* Preview always visible */}
          <div className="h-full w-full">
            <main id="editor-main">
              <PreviewPane />
            </main>
          </div>
          {/* Sidebar as overlay drawer */}
          {sidebarOpen && (
            <>
              <div
                className="absolute inset-0 z-30 bg-black/40 transition-opacity"
                onClick={closeSidebar}
                role="presentation"
              />
              <div className="absolute inset-y-0 left-0 z-40 w-[85vw] max-w-sm animate-in slide-in-from-left duration-200 shadow-xl">
                <div className="relative h-full">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-2 top-2 z-50 h-7 w-7"
                    onClick={closeSidebar}
                    aria-label="Close sidebar"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <EditorSidebar />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // ─── Desktop/tablet layout: resizable split pane ────────────────────
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <EditorSkipLink />
      <AnnouncerRegion />
      <KeyboardShortcutsDialog />
      <EditorToolbar
        storeName={storeName}
        storeId={storeId}
        onToggleSidebar={toggleSidebar}
        sidebarOpen={sidebarOpen}
      />
      <ResizablePanelGroup orientation="horizontal" className="flex-1">
        {sidebarOpen && (
          <>
            <ResizablePanel
              defaultSize="30%"
              minSize="280px"
              maxSize="50%"
              id="editor-sidebar"
            >
              <EditorSidebar />
            </ResizablePanel>
            <ResizableHandle withHandle />
          </>
        )}
        <ResizablePanel
          defaultSize={sidebarOpen ? '70%' : '100%'}
          id="editor-preview"
        >
          <main id="editor-main">
            <PreviewPane />
          </main>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Public component
// ---------------------------------------------------------------------------

interface EditorLayoutProps {
  storeId: string;
  storeName: string;
  storeSlug: string;
  initialConfig: StorefrontConfig;
  hasDraft?: boolean;
}

export function EditorLayout({
  storeId,
  storeName,
  storeSlug,
  initialConfig,
  hasDraft,
}: EditorLayoutProps) {
  return (
    <AppearanceEditorProvider
      storeId={storeId}
      storeSlug={storeSlug}
      initialConfig={initialConfig}
      hasDraft={hasDraft}
    >
      <EditorInner storeName={storeName} storeId={storeId} />
    </AppearanceEditorProvider>
  );
}
