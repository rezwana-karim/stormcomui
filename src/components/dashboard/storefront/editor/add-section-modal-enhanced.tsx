'use client';

/**
 * Add Section Modal
 *
 * Enhanced modal for adding sections with:
 * - Category filtering
 * - Search functionality
 * - Section previews and metadata
 * - Visual section registry display
 */

import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Plus, X } from 'lucide-react';
import * as Icons from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  SECTION_REGISTRY,
  SECTION_CATEGORIES,
  searchSections,
  getSectionsByCategory,
  type SectionCategory,
  type SectionRegistryEntry,
} from '@/lib/storefront/section-registry';
import type { SectionId } from '@/lib/storefront/types';

interface AddSectionModalEnhancedProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddSection: (sectionId: SectionId) => void;
  disabledSections?: SectionId[]; // Sections already added
}

/**
 * Section card component
 */
function SectionCard({
  section,
  isDisabled,
  onAdd,
}: {
  section: SectionRegistryEntry;
  isDisabled: boolean;
  onAdd: () => void;
}) {
  // Dynamically get icon component
  const IconComponent = (Icons as Record<string, React.ComponentType<{ className?: string }>>)[
    section.icon
  ] ?? Icons.Square;

  return (
    <button
      onClick={onAdd}
      disabled={isDisabled}
      className={cn(
        'relative flex flex-col gap-3 p-4 rounded-lg border-2 transition-all text-left',
        isDisabled
          ? 'border-border bg-muted/50 opacity-50 cursor-not-allowed'
          : 'border-border hover:border-primary hover:shadow-md',
      )}
      aria-label={`Add ${section.name} section`}
      aria-disabled={isDisabled}
    >
      {/* Icon */}
      <div className="flex items-start justify-between">
        <div className="p-2 rounded-lg bg-primary/10">
          <IconComponent className="h-5 w-5 text-primary" />
        </div>
        {isDisabled && (
          <Badge variant="secondary" className="text-xs">
            Added
          </Badge>
        )}
      </div>

      {/* Info */}
      <div className="space-y-1">
        <div className="font-semibold text-sm flex items-center gap-2">
          {section.name}
          {section.isPremium && (
            <Badge variant="secondary" className="text-xs">
              Pro
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {section.description}
        </p>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap gap-1">
        {section.tags.slice(0, 3).map((tag) => (
          <Badge key={tag} variant="outline" className="text-xs px-2 py-0">
            {tag}
          </Badge>
        ))}
      </div>
    </button>
  );
}

export function AddSectionModalEnhanced({
  open,
  onOpenChange,
  onAddSection,
  disabledSections = [],
}: AddSectionModalEnhancedProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    SectionCategory | 'all'
  >('all');

  // Filter and search sections
  const filteredSections = useMemo(() => {
    let sections = searchQuery
      ? searchSections(searchQuery)
      : SECTION_REGISTRY;

    if (selectedCategory !== 'all') {
      sections = sections.filter(
        (section) => section.category === selectedCategory,
      );
    }

    return sections;
  }, [searchQuery, selectedCategory]);

  const handleAddSection = (sectionId: SectionId) => {
    if (!disabledSections.includes(sectionId)) {
      onAddSection(sectionId);
      onOpenChange(false);
      setSearchQuery('');
      setSelectedCategory('all');
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Add Section</DialogTitle>
          <DialogDescription>
            Choose a section to add to your storefront. Organize by category or
            search by name.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col gap-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search sections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10"
              aria-label="Search sections"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                onClick={handleClearSearch}
                aria-label="Clear search"
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>

          {/* Category Tabs */}
          <Tabs
            value={selectedCategory}
            onValueChange={(value) =>
              setSelectedCategory(value as SectionCategory | 'all')
            }
            className="flex-1 overflow-hidden flex flex-col"
          >
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="all">All</TabsTrigger>
              {SECTION_CATEGORIES.map((category) => (
                <TabsTrigger key={category.id} value={category.id}>
                  {category.name}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* All Sections */}
            <TabsContent
              value="all"
              className="flex-1 overflow-y-auto mt-4 pr-2"
            >
              {filteredSections.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {filteredSections.map((section) => (
                    <SectionCard
                      key={section.id}
                      section={section}
                      isDisabled={disabledSections.includes(section.id)}
                      onAdd={() => handleAddSection(section.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Search className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="font-semibold text-lg">No sections found</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    Try adjusting your search or filters
                  </p>
                </div>
              )}
            </TabsContent>

            {/* Category-specific tabs */}
            {SECTION_CATEGORIES.map((category) => {
              const categorySections = getSectionsByCategory(category.id);
              const filteredCategorySections = searchQuery
                ? categorySections.filter((section) =>
                    searchSections(searchQuery).some(
                      (s) => s.id === section.id,
                    ),
                  )
                : categorySections;

              return (
                <TabsContent
                  key={category.id}
                  value={category.id}
                  className="flex-1 overflow-y-auto mt-4 pr-2"
                >
                  <div className="mb-4">
                    <h3 className="font-semibold text-sm">
                      {category.name} Sections
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      {category.description}
                    </p>
                  </div>

                  {filteredCategorySections.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {filteredCategorySections.map((section) => (
                        <SectionCard
                          key={section.id}
                          section={section}
                          isDisabled={disabledSections.includes(section.id)}
                          onAdd={() => handleAddSection(section.id)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <p className="text-sm text-muted-foreground">
                        No sections in this category match your search
                      </p>
                    </div>
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-xs text-muted-foreground">
            {filteredSections.length} section{filteredSections.length !== 1 ? 's' : ''}{' '}
            available
          </div>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
