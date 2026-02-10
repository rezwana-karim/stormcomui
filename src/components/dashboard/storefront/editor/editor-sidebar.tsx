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

import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { SortableSection } from './sortable-section';
import { useAppearanceEditor } from './appearance-editor-context';
import { ThemeSettingsPanel } from './theme-settings-panel';
import { SectionSettingsPanel } from './section-settings-panel';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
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

type SidebarView = 'sections' | 'theme';

export function EditorSidebar() {
  const {
    config,
    selectedSection,
    selectSection,
    updateConfig,
    reorderSections,
  } = useAppearanceEditor();

  const [view, setView] = useState<SidebarView>('sections');

  // ─── DnD sensors ────────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  // Defensive fallback for sectionOrder in case config hasn't been hydrated yet
  const sectionOrder = config.sectionOrder ?? DEFAULT_SECTION_ORDER;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sectionOrder.indexOf(active.id as SectionId);
    const newIndex = sectionOrder.indexOf(over.id as SectionId);
    reorderSections(arrayMove(sectionOrder, oldIndex, newIndex));
  };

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
    <div className="flex h-full flex-col overflow-hidden border-r bg-background">
      {/* View switcher header */}
      <div className="flex items-center gap-1 border-b px-3 py-2">
        <Button
          variant={view === 'sections' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setView('sections')}
          className="gap-1.5 text-xs"
        >
          <Settings2 className="h-3.5 w-3.5" />
          Sections
        </Button>
        <Button
          variant={view === 'theme' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setView('theme')}
          className="gap-1.5 text-xs"
        >
          <Palette className="h-3.5 w-3.5" />
          Theme
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        {view === 'sections' && (
          <div className="space-y-1.5 p-3">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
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
                    <SortableSection
                      key={sectionId}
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
                  );
                })}
              </SortableContext>
            </DndContext>

            <Separator className="my-3" />

            {/* Footer is always at the bottom — not draggable */}
            <button
              className="flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent/50"
              onClick={() => {
                // TODO: open footer editor in future phase
              }}
            >
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
              Footer
            </button>
          </div>
        )}

        {view === 'theme' && (
          <div className="p-4">
            <ThemeSettingsPanel />
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
