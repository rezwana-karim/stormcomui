'use client';

/**
 * Appearance Editor Context Provider
 *
 * Wraps the zustand store and temporal middleware into a React context
 * so child components can access editor state + actions via useAppearanceEditor().
 *
 * Key design decisions:
 * - canUndo/canRedo are derived via zustand selectors for reactive updates
 *   (NOT called once from getState() — that wouldn't re-render on changes)
 * - Provider initializes the store with the server-fetched config on mount
 */

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import { useStore } from 'zustand';
import {
  useEditorStore,
  editorTemporalActions,
  type ViewportMode,
} from '@/lib/stores/appearance-editor-store';
import type { StorefrontConfig, SectionId } from '@/lib/storefront/types';

// ---------------------------------------------------------------------------
// Context value shape
// ---------------------------------------------------------------------------

interface EditorContextValue {
  // State
  config: StorefrontConfig;
  selectedSection: SectionId | null;
  viewportMode: ViewportMode;
  inspectorMode: boolean;
  isDirty: boolean;
  isSaving: boolean;
  lastSaved: Date | null;

  // Actions
  updateConfig: (updates: Partial<StorefrontConfig>) => void;
  updateSection: <K extends keyof StorefrontConfig>(
    sectionId: K,
    updates: Partial<StorefrontConfig[K]>,
  ) => void;
  reorderSections: (order: SectionId[]) => void;
  duplicateSection: (sectionId: SectionId) => void;
  selectSection: (id: SectionId | null) => void;
  setViewportMode: (mode: ViewportMode) => void;
  toggleInspector: () => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;

  // Persistence
  save: () => Promise<void>;

  // Draft state
  hasDraft: boolean;

  // Metadata
  storeId: string;
  storeSlug: string;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const EditorContext = createContext<EditorContextValue | null>(null);

/**
 * Access the appearance editor context.
 * Must be called inside <AppearanceEditorProvider>.
 */
export function useAppearanceEditor(): EditorContextValue {
  const ctx = useContext(EditorContext);
  if (!ctx) {
    throw new Error(
      'useAppearanceEditor must be used within <AppearanceEditorProvider>',
    );
  }
  return ctx;
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

interface AppearanceEditorProviderProps {
  children: ReactNode;
  storeId: string;
  storeSlug: string;
  initialConfig: StorefrontConfig;
  hasDraft?: boolean;
}

export function AppearanceEditorProvider({
  children,
  storeId,
  storeSlug,
  initialConfig,
  hasDraft: initialHasDraft,
}: AppearanceEditorProviderProps) {
  // Zustand store selectors ─ reactive updates
  const config = useEditorStore((s) => s.config);
  const selectedSection = useEditorStore((s) => s.selectedSection);
  const viewportMode = useEditorStore((s) => s.viewportMode);
  const inspectorMode = useEditorStore((s) => s.inspectorMode);
  const isDirty = useEditorStore((s) => s.isDirty);
  const isSaving = useEditorStore((s) => s.isSaving);
  const lastSaved = useEditorStore((s) => s.lastSaved);
  const updateConfig = useEditorStore((s) => s.updateConfig);
  const updateSection = useEditorStore((s) => s.updateSection);
  const reorderSections = useEditorStore((s) => s.reorderSections);
  const duplicateSection = useEditorStore((s) => s.duplicateSection);
  const selectSection = useEditorStore((s) => s.setSelectedSection);
  const setViewportMode = useEditorStore((s) => s.setViewportMode);
  const toggleInspector = useEditorStore((s) => s.toggleInspector);
  const saveConfig = useEditorStore((s) => s.saveConfig);
  const resetConfig = useEditorStore((s) => s.resetConfig);
  const hasDraft = useEditorStore((s) => s.hasDraft);
  const setHasDraft = useEditorStore((s) => s.setHasDraft);

  // Temporal (undo/redo) — derive canUndo/canRedo reactively
  // Use useStore() with the temporal StoreApi for reactive subscriptions
  const pastStates = useStore(useEditorStore.temporal, (s) => s.pastStates);
  const futureStates = useStore(useEditorStore.temporal, (s) => s.futureStates);
  const canUndo = pastStates.length > 0;
  const canRedo = futureStates.length > 0;

  // Initialize store with server-fetched config.
  // Use useLayoutEffect so the store is hydrated before the first browser paint,
  // minimizing flash of default values. The initial store state has safe defaults
  // (sectionOrder: DEFAULT_SECTION_ORDER) so children won't crash before this fires.
  const initialized = useRef(false);
  useLayoutEffect(() => {
    if (!initialized.current) {
      resetConfig(initialConfig);
      setHasDraft(!!initialHasDraft);
      editorTemporalActions().clear();
      initialized.current = true;
    }
  }, [initialConfig, resetConfig, setHasDraft, initialHasDraft]);

  // Re-initialize if initialConfig changes (e.g., hot reload)
  useEffect(() => {
    return () => {
      initialized.current = false;
    };
  }, [initialConfig]);

  const undo = useCallback(() => {
    editorTemporalActions().undo();
    useEditorStore.setState({ isDirty: true });
  }, []);
  const redo = useCallback(() => {
    editorTemporalActions().redo();
    useEditorStore.setState({ isDirty: true });
  }, []);
  const save = useCallback(() => saveConfig(storeId), [saveConfig, storeId]);

  const value: EditorContextValue = {
    config,
    selectedSection,
    viewportMode,
    inspectorMode,
    isDirty,
    isSaving,
    lastSaved,
    updateConfig,
    updateSection,
    reorderSections,
    duplicateSection,
    selectSection,
    setViewportMode,
    toggleInspector,
    undo,
    redo,
    canUndo,
    canRedo,
    save,
    hasDraft,
    storeId,
    storeSlug,
  };

  return (
    <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
  );
}
