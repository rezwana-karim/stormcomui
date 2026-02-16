'use client';

/**
 * Enhanced Add Section Modal
 *
 * Searchable, categorised modal (Command-K style) for adding sections
 * to the storefront. Uses section-registry.ts for metadata.
 */

import { useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Plus } from 'lucide-react';
import {
  SECTION_REGISTRY,
  getCategoryLabel,
  getSectionsByCategory,
  type SectionCategory,
} from '@/lib/storefront/section-registry';
import type { SectionId } from '@/lib/storefront/types';

interface AddSectionModalEnhancedProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (sectionId: SectionId) => void;
  /** Section IDs already in use */
  activeSections: SectionId[];
}

const CATEGORY_ORDER: SectionCategory[] = [
  'header',
  'commerce',
  'marketing',
  'social',
  'content',
];

export function AddSectionModalEnhanced({
  open,
  onOpenChange,
  onAdd,
  activeSections,
}: AddSectionModalEnhancedProps) {
  const [search, setSearch] = useState('');

  const grouped = useMemo(() => {
    const all = getSectionsByCategory();
    const term = search.toLowerCase().trim();
    if (!term) return all;

    const filtered = new Map<SectionCategory, typeof SECTION_REGISTRY>();
    for (const [cat, entries] of all) {
      const matching = entries.filter(
        (e) =>
          e.label.toLowerCase().includes(term) ||
          e.description.toLowerCase().includes(term) ||
          getCategoryLabel(cat).toLowerCase().includes(term),
      );
      if (matching.length > 0) filtered.set(cat, matching);
    }
    return filtered;
  }, [search]);

  const totalResults = useMemo(
    () => Array.from(grouped.values()).reduce((s, e) => s + e.length, 0),
    [grouped],
  );

  const handleAdd = (sectionId: SectionId) => {
    onAdd(sectionId);
    onOpenChange(false);
    setSearch('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Section</DialogTitle>
          <DialogDescription>
            Browse and add available sections to your storefront layout
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            placeholder="Search sections…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
            aria-label="Search available sections"
          />
        </div>

        <ScrollArea className="max-h-[50vh]">
          {totalResults === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No sections match &ldquo;{search}&rdquo;
            </p>
          ) : (
            <div className="space-y-4 py-1">
              {CATEGORY_ORDER.map((cat) => {
                const entries = grouped.get(cat);
                if (!entries) return null;
                return (
                  <section key={cat} aria-labelledby={`cat-${cat}`}>
                    <h3
                      id={`cat-${cat}`}
                      className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1 mb-1.5"
                    >
                      {getCategoryLabel(cat)}
                    </h3>
                    <ul className="space-y-1" role="list">
                      {entries.map((entry) => {
                        const isAdded = activeSections.includes(entry.id);
                        const Icon = entry.icon;
                        return (
                          <li key={entry.id}>
                            <button
                              type="button"
                              disabled={isAdded}
                              onClick={() => handleAdd(entry.id)}
                              aria-label={
                                isAdded
                                  ? `${entry.label} – already added`
                                  : `Add ${entry.label} section`
                              }
                              className="flex items-start gap-2.5 w-full p-2 rounded-md text-left transition-colors hover:bg-muted/50 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span
                                className="mt-0.5 flex items-center justify-center h-8 w-8 rounded bg-muted shrink-0"
                                aria-hidden="true"
                              >
                                <Icon className="h-4 w-4 text-muted-foreground" />
                              </span>
                              <span className="flex flex-col min-w-0 flex-1">
                                <span className="text-sm font-medium leading-tight flex items-center gap-1.5">
                                  {entry.label}
                                  {isAdded && (
                                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                      Added
                                    </Badge>
                                  )}
                                </span>
                                <span className="text-xs text-muted-foreground leading-snug mt-0.5">
                                  {entry.description}
                                </span>
                              </span>
                              {!isAdded && (
                                <Plus className="h-4 w-4 mt-1 text-muted-foreground shrink-0" aria-hidden="true" />
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
