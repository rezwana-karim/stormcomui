/**
 * Appearance Editor Store
 *
 * Zustand store with undo/redo support (via zundo temporal middleware)
 * for the Shopify-style visual theme editor.
 *
 * Manages:
 * - StorefrontConfig state + dirty tracking
 * - Selected section / viewport / inspector mode
 * - Save to API with optimistic UI
 * - Undo/redo history (50 state limit)
 */

import { create } from 'zustand';
import { temporal } from 'zundo';
import type { StorefrontConfig, SectionId } from '@/lib/storefront/types';
import { DEFAULT_SECTION_ORDER } from '@/lib/storefront/defaults';
import { getThemeTemplate } from '@/lib/storefront/theme-templates';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

export interface EditorState {
  // --- state ---------------------------------------------------------------
  config: StorefrontConfig;
  selectedSection: SectionId | null;
  viewportMode: ViewportMode;
  inspectorMode: boolean;
  isDirty: boolean;
  isSaving: boolean;
  lastSaved: Date | null;

  // --- actions -------------------------------------------------------------
  updateConfig: (updates: Partial<StorefrontConfig>) => void;
  updateSection: <K extends keyof StorefrontConfig>(
    sectionId: K,
    updates: Partial<StorefrontConfig[K]>,
  ) => void;
  reorderSections: (newOrder: SectionId[]) => void;
  duplicateSection: (sectionId: SectionId) => void;
  setSelectedSection: (sectionId: SectionId | null) => void;
  setViewportMode: (mode: ViewportMode) => void;
  toggleInspector: () => void;
  resetConfig: (config: StorefrontConfig) => void;
  saveConfig: (storeId: string) => Promise<void>;
  markClean: () => void;
  hasDraft: boolean;
  setHasDraft: (hasDraft: boolean) => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useEditorStore = create<EditorState>()(
  temporal(
    (set, get) => ({
      // Initial state (hydrated by EditorProvider via resetConfig)
      // Must include sectionOrder and theme to prevent crash on first render
      config: {
        sectionOrder: DEFAULT_SECTION_ORDER,
        theme: getThemeTemplate('modern').theme,
      } as StorefrontConfig,
      selectedSection: null,
      viewportMode: 'desktop' as ViewportMode,
      inspectorMode: false,
      isDirty: false,
      isSaving: false,
      lastSaved: null,
      hasDraft: false,

      // ─── Actions ──────────────────────────────────────────────────────

      updateConfig: (updates) => {
        set((state) => ({
          config: { ...state.config, ...updates },
          isDirty: true,
        }));
      },

      updateSection: (sectionId, updates) =>
        set((state) => {
          const current = state.config[sectionId];
          // Handle both object sections and array sections (discountBanners)
          if (Array.isArray(current)) {
            return {
              config: { ...state.config, [sectionId]: updates as StorefrontConfig[typeof sectionId] },
              isDirty: true,
            };
          }
          return {
            config: {
              ...state.config,
              [sectionId]: {
                ...(current as unknown as Record<string, unknown>),
                ...(updates as unknown as Record<string, unknown>),
              },
            },
            isDirty: true,
          };
        }),

      reorderSections: (newOrder) =>
        set((state) => ({
          config: { ...state.config, sectionOrder: newOrder },
          isDirty: true,
        })),

      duplicateSection: (sectionId) =>
        set((state) => {
          // Clone the section data
          const currentSection = state.config[sectionId];
          if (!currentSection) return state;

          // Deep clone the section to avoid reference issues
          const clonedSection = JSON.parse(JSON.stringify(currentSection));

          // For sections with titles, append " (Copy)" to differentiate
          if (typeof clonedSection === 'object' && 'title' in clonedSection) {
            clonedSection.title = `${clonedSection.title} (Copy)`;
          }

          // Insert the duplicated section right after the original
          const currentOrder = state.config.sectionOrder || [];
          const index = currentOrder.indexOf(sectionId);
          const newOrder = [...currentOrder];
          if (index !== -1) {
            newOrder.splice(index + 1, 0, sectionId);
          }

          return {
            config: {
              ...state.config,
              [sectionId]: clonedSection,
              sectionOrder: newOrder,
            },
            isDirty: true,
          };
        }),

      setSelectedSection: (sectionId) => set({ selectedSection: sectionId }),

      setViewportMode: (mode) => set({ viewportMode: mode }),

      toggleInspector: () =>
        set((state) => ({ inspectorMode: !state.inspectorMode })),

      resetConfig: (config) =>
        set({ config, isDirty: false, selectedSection: null }),

      saveConfig: async (storeId) => {
        set({ isSaving: true });
        try {
          const response = await fetch(`/api/stores/${storeId}/storefront/draft`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(get().config),
          });
          if (!response.ok) {
            const data = await response.json();
            throw new Error(data.error || 'Save failed');
          }
          set({ isDirty: false, isSaving: false, lastSaved: new Date(), hasDraft: true });
        } catch (error) {
          set({ isSaving: false });
          throw error;
        }
      },

      setHasDraft: (hasDraft) => set({ hasDraft }),

      markClean: () => set({ isDirty: false }),
    }),
    {
      // Temporal (undo/redo) options
      limit: 50,
      // Only track config changes (not UI state like selectedSection)
      partialize: (state) => ({
        config: state.config,
      }),
      // Reference equality on config prevents recording duplicate past states
      // when non-config state changes (selectedSection, viewportMode, etc.)
      // updateConfig/updateSection/reorderSections all create new config objects
      // via spread, so reference inequality correctly signals a real change.
      equality: (pastState, currentState) =>
        pastState.config === currentState.config,
    },
  ),
);

// Export temporal actions for direct access
export const editorTemporalActions = () => useEditorStore.temporal.getState();
