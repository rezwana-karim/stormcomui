'use client';

/**
 * Sortable Section
 *
 * A draggable section item in the sidebar list.
 * Uses @dnd-kit/sortable for drag handles and animated transitions.
 * Shows section label, drag handle, enable/disable toggle, and selection state.
 */

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ChevronRight } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { SectionId } from '@/lib/storefront/types';

interface SortableSectionProps {
  id: SectionId;
  label: string;
  icon: React.ReactNode;
  enabled: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onToggle: (enabled: boolean) => void;
}

export function SortableSection({
  id,
  label,
  icon,
  enabled,
  isSelected,
  onSelect,
  onToggle,
}: SortableSectionProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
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
        'group flex items-center gap-2 rounded-lg border px-3 py-2.5',
        'cursor-pointer transition-colors hover:bg-accent/50',
        isSelected && 'bg-accent border-primary ring-1 ring-primary/20',
        isDragging && 'opacity-50 shadow-lg z-50',
        !enabled && 'opacity-60',
      )}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
    >
      {/* Drag handle */}
      <button
        {...attributes}
        {...listeners}
        className="shrink-0 cursor-grab p-0.5 text-muted-foreground hover:text-foreground active:cursor-grabbing"
        onClick={(e) => e.stopPropagation()}
        aria-label={`Drag to reorder ${label}`}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* Section icon */}
      <div className="shrink-0 text-muted-foreground">{icon}</div>

      {/* Section label */}
      <span className="flex-1 text-sm font-medium truncate">{label}</span>

      {/* Enabled toggle */}
      <Switch
        checked={enabled}
        onCheckedChange={(checked) => {
          onToggle(checked);
        }}
        onClick={(e) => e.stopPropagation()}
        aria-label={`Toggle ${label} visibility`}
        className="shrink-0"
      />

      {/* Chevron indicating drill-down */}
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}
