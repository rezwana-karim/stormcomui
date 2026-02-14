'use client';

/**
 * Editor Sidebar
 *
 * Left panel of the split-pane editor.
 * Two views:
 * - "sections" — Drag-and-drop section list with enable/disable toggles
 * - "theme"    — Theme settings panel (colors, typography, layout)
 *
 * When a section is selected, shows that section's specific editor
 * via SectionSettingsPanel with a back button.
 */

import { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { SortableSection } from './sortable-section';
import { AddSectionModal } from './add-section-modal';
import { RemoveSectionDialog } from './remove-section-dialog';
import { useAppearanceEditor } from './appearance-editor-context';
import { ThemeSettingsPanel } from './theme-settings-panel';
import { SectionSettingsPanel } from './section-settings-panel';
import { VersionHistoryPanel } from './version-history-panel';
import { ThemeMarketplacePanel } from './theme-marketplace-panel';
import { AIColorPaletteGenerator } from './ai-color-palette-generator';
import { AppEmbedsPanel } from './app-embeds-panel';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sparkles,
  Shield,
  LayoutGrid,
  Megaphone,
  Mail,
  Star,
  TrendingUp,
  Image as ImageIcon,
  ArrowLeft,
  Palette,
  Settings2,
  Plus,
  MoreVertical,
  Trash2,
  History,
  Store,
  Wand2,
  Puzzle,
} from 'lucide-react';
import type { SectionId, StorefrontConfig } from '@/lib/storefront/types';
import { DEFAULT_SECTION_ORDER } from '@/lib/storefront/defaults';

// ---------------------------------------------------------------------------
// Section metadata
// ---------------------------------------------------------------------------

const SECTION_META: Record<
  SectionId,
  { label: string; icon: React.ReactNode }
> = {
  hero: { label: 'Hero Section', icon: <Sparkles className="h-4 w-4" /> },
  trustBadges: {
    label: 'Trust Badges',
    icon: <Shield className="h-4 w-4" />,
  },
  categories: {
    label: 'Product Categories',
    icon: <LayoutGrid className="h-4 w-4" />,
  },
  featuredProducts: {
    label: 'Featured Products',
    icon: <Star className="h-4 w-4" />,
  },
  testimonials: {
    label: 'Testimonials',
    icon: <TrendingUp className="h-4 w-4" />,
  },
  brands: {
    label: 'Brands & Partners',
    icon: <ImageIcon className="h-4 w-4" />,
  },
  newsletter: {
    label: 'Newsletter Signup',
    icon: <Mail className="h-4 w-4" />,
  },
  discountBanners: {
    label: 'Discount Banners',
    icon: <Megaphone className="h-4 w-4" />,
  },
  content: {
    label: 'Custom Content',
    icon: <LayoutGrid className="h-4 w-4" />,
  },
};

// ---------------------------------------------------------------------------
// Helper: check if section is enabled (handles both object and array sections)
// ---------------------------------------------------------------------------

function isSectionEnabled(
  config: StorefrontConfig,
  sectionId: SectionId,
): boolean {
  const section = config[sectionId];
  if (Array.isArray(section)) {
    return section.length > 0; // discountBanners — has items
  }
  if (section && typeof section === 'object' && 'enabled' in section) {
    return section.enabled as boolean;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

type SidebarView = 'sections' | 'theme' | 'history' | 'marketplace' | 'ai-colors' | 'apps';

export function EditorSidebar() {
  const {
    config,
    selectedSection,
    selectSection,
    updateConfig,
    reorderSections,
  } = useAppearanceEditor();

  const [view, setView] = useState<SidebarView>('sections');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [sectionToRemove, setSectionToRemove] = useState<{
    id: SectionId;
    label: string;
  } | null>(null);
  const [dragAnnouncement, setDragAnnouncement] = useState('');

  // ─── DnD sensors ────────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  // Defensive fallback for sectionOrder in case config hasn't been hydrated yet
  const sectionOrder = config.sectionOrder ?? DEFAULT_SECTION_ORDER;

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const meta = SECTION_META[active.id as SectionId];
    if (meta) {
      setDragAnnouncement(`Picked up ${meta.label}. Use arrow keys to reorder.`);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      setDragAnnouncement('');
      return;
    }

    const oldIndex = sectionOrder.indexOf(active.id as SectionId);
    const newIndex = sectionOrder.indexOf(over.id as SectionId);
    const newOrder = arrayMove(sectionOrder, oldIndex, newIndex);
    reorderSections(newOrder);

    // Announce the new position
    const meta = SECTION_META[active.id as SectionId];
    if (meta) {
      setDragAnnouncement(
        `${meta.label} moved to position ${newIndex + 1} of ${sectionOrder.length}`,
      );
    }
  };

  // Clear announcements after they've been read
  useEffect(() => {
    if (dragAnnouncement) {
      const timer = setTimeout(() => setDragAnnouncement(''), 1000);
      return () => clearTimeout(timer);
    }
  }, [dragAnnouncement]);

  // ─── Toggle section enable/disable ──────────────────────────────────
  const toggleSection = (sectionId: SectionId, enabled: boolean) => {
    const section = config[sectionId];
    if (Array.isArray(section)) {
      // Can't toggle discountBanners array — skip
      return;
    }
    if (section && typeof section === 'object') {
      updateConfig({
        [sectionId]: { ...section, enabled },
      } as Partial<StorefrontConfig>);
    }
  };

  // ─── Add section to end of order ────────────────────────────────────
  const handleAddSection = (sectionId: SectionId) => {
    const newOrder = [...sectionOrder, sectionId];
    reorderSections(newOrder);
    
    // Enable the section by default when adding
    const section = config[sectionId];
    if (section && typeof section === 'object' && 'enabled' in section) {
      updateConfig({
        [sectionId]: { ...section, enabled: true },
      } as Partial<StorefrontConfig>);
    }
  };

  // ─── Remove section from order ──────────────────────────────────────
  const handleRemoveSection = (sectionId: SectionId) => {
    const meta = SECTION_META[sectionId];
    if (!meta) return;
    
    setSectionToRemove({ id: sectionId, label: meta.label });
    setRemoveDialogOpen(true);
  };

  const confirmRemoveSection = () => {
    if (!sectionToRemove) return;
    
    const newOrder = sectionOrder.filter((id) => id !== sectionToRemove.id);
    reorderSections(newOrder);
    
    // If this section was selected, clear selection
    if (selectedSection === sectionToRemove.id) {
      selectSection(null);
    }
    
    setSectionToRemove(null);
  };

  // ─── Section detail view (drill-down) ───────────────────────────────
  if (selectedSection) {
    const meta = SECTION_META[selectedSection];
    return (
      <div className="flex h-full flex-col overflow-hidden border-r bg-background">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => selectSection(null)}
            className="gap-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <div className="flex items-center gap-2 text-sm font-medium">
            {meta?.icon}
            {meta?.label}
          </div>
        </div>
        <ScrollArea className="min-h-0 flex-1 p-4">
          <SectionSettingsPanel sectionId={selectedSection} />
        </ScrollArea>
      </div>
    );
  }

  // ─── Section list view ──────────────────────────────────────────────
  return (
    <>
      {/* ARIA live region for drag-and-drop announcements */}
      <div
        role="status"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      >
        {dragAnnouncement}
      </div>

      <div className="flex h-full flex-col overflow-hidden border-r bg-background">
        {/* View switcher header */}
        <div className="grid grid-cols-3 gap-1 border-b px-2 py-2">
        <Button
          variant={view === 'sections' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setView('sections')}
          className="gap-1.5 text-xs"
        >
          <Settings2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sections</span>
        </Button>
        <Button
          variant={view === 'theme' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setView('theme')}
          className="gap-1.5 text-xs"
        >
          <Palette className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Theme</span>
        </Button>
        <Button
          variant={view === 'history' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setView('history')}
          className="gap-1.5 text-xs"
        >
          <History className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">History</span>
        </Button>
        <Button
          variant={view === 'marketplace' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setView('marketplace')}
          className="gap-1.5 text-xs"
        >
          <Store className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Market</span>
        </Button>
        <Button
          variant={view === 'ai-colors' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setView('ai-colors')}
          className="gap-1.5 text-xs"
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">AI Colors</span>
        </Button>
        <Button
          variant={view === 'apps' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setView('apps')}
          className="gap-1.5 text-xs"
        >
          <Puzzle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Apps</span>
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        {view === 'sections' && (
          <div className="space-y-1.5 p-3">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={sectionOrder}
                strategy={verticalListSortingStrategy}
              >
                {sectionOrder.map((sectionId) => {
                  const meta = SECTION_META[sectionId];
                  if (!meta) return null;
                  return (
                    <div key={sectionId} className="group relative">
                      <SortableSection
                        id={sectionId}
                        label={meta.label}
                        icon={meta.icon}
                        enabled={isSectionEnabled(config, sectionId)}
                        isSelected={selectedSection === sectionId}
                        onSelect={() => selectSection(sectionId)}
                        onToggle={(enabled) =>
                          toggleSection(sectionId, enabled)
                        }
                      />
                      {/* Section actions dropdown */}
                      <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                              <span className="sr-only">Section actions</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveSection(sectionId);
                              }}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Remove Section
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  );
                })}
              </SortableContext>
            </DndContext>

              <Separator className="my-3" />

              {/* Add section button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(true)}
                className="w-full justify-start gap-2 text-sm font-medium"
              >
                <Plus className="h-4 w-4" />
                Add Section
              </Button>

              <Separator className="my-3" />

              {/* Footer is always at the bottom — not draggable */}
              <button
                className="flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors opacity-50 cursor-not-allowed"
                disabled
                aria-disabled="true"
                aria-label="Footer editor (coming soon)"
              >
                <ImageIcon className="h-4 w-4 text-muted-foreground" />
                Footer
                <span className="ml-auto text-[10px] text-muted-foreground">Soon</span>
              </button>
            </div>
          )}

          {view === 'theme' && (
            <div className="p-4">
              <ThemeSettingsPanel />
            </div>
          )}

          {view === 'history' && (
            <VersionHistoryPanel />
          )}

          {view === 'marketplace' && (
            <ThemeMarketplacePanel
              currentTheme={config.theme}
              onApplyTheme={(theme) => {
                updateConfig({ ...config, theme });
              }}
            />
          )}

          {view === 'ai-colors' && (
            <div className="p-4">
              <AIColorPaletteGenerator
                currentTheme={config.theme}
                onApplyColors={(colors) => {
                  updateConfig({
                    ...config,
                    theme: { ...config.theme, colors },
                  });
                }}
              />
            </div>
          )}

          {view === 'apps' && (
            <AppEmbedsPanel />
          )}
        </ScrollArea>
      </div>

      {/* Add Section Modal */}
      <AddSectionModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        currentSections={sectionOrder}
        onAddSection={handleAddSection}
      />

      {/* Remove Section Dialog */}
      <RemoveSectionDialog
        open={removeDialogOpen}
        onOpenChange={setRemoveDialogOpen}
        section={sectionToRemove}
        onConfirm={confirmRemoveSection}
      />
    </>
  );
}
