"use client";
/**
 * Category Filters Block
 *
 * Ported from tailwind-css-prebuild-ui-themes
 * ecommerce/category-filters/sidebar_filters.jsx
 *
 * Provides:
 *  – FilterSidebar: desktop-permanent sidebar
 *  – FilterMobileDrawer: mobile sheet/drawer
 *  – ActiveFiltersBar: active filter chips with clear button
 *  – SortDropdown: sort-order selector
 *
 * All colours use CSS theme variables.
 */

import { useState } from "react";
import { SlidersHorizontal, X, ChevronDown, ChevronUp, Check } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { CategoryFiltersProps, FilterGroup, ActiveFilter } from "../types";

// ── Sort Dropdown ─────────────────────────────────────────────────────
export function SortDropdown({
  sortOptions: options = [],
  currentSort,
  onSortChange,
}: Pick<CategoryFiltersProps, "sortOptions" | "currentSort" | "onSortChange">) {
  const current = options.find((o: { value: string; label: string }) => o.value === currentSort) ?? options[0];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          Sort: {current?.label ?? "Select"}
          <ChevronDown className="size-3.5" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-44 p-1">
        {options.map((opt: { value: string; label: string }) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onSortChange?.(opt.value)}
            className={cn(
              "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
              opt.value === currentSort
                ? "bg-primary text-primary-foreground font-medium"
                : "text-foreground hover:bg-muted",
            )}
          >
            {opt.value === currentSort && (
              <Check className="size-3.5 shrink-0" aria-hidden="true" />
            )}
            {opt.label}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

// ── Active Filter Chips ────────────────────────────────────────────────
export function ActiveFiltersBar({
  activeFilters = [],
  onClearFilter,
  onClearAll,
}: Pick<CategoryFiltersProps, "activeFilters" | "onClearFilter" | "onClearAll">) {
  if (activeFilters.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 py-3">
      <span className="text-xs font-medium text-muted-foreground shrink-0">Filters:</span>
      {activeFilters.map((filter) => (
        <Badge
          key={`${filter.id}-${filter.value}`}
          variant="secondary"
          className="gap-1 pl-2.5 pr-1 py-1 text-xs"
        >
          {filter.label}: {filter.value}
          <button
            type="button"
            onClick={() => onClearFilter?.(filter)}
            className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20 transition-colors"
            aria-label={`Remove ${filter.label} filter`}
          >
            <X className="size-2.5" aria-hidden="true" />
          </button>
        </Badge>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs text-muted-foreground underline hover:text-foreground"
      >
        Clear all
      </button>
    </div>
  );
}

// ── Single filter group (accordion-style) ─────────────────────────────
function FilterGroupPanel({
  group,
  onFilterChange,
}: {
  group: FilterGroup;
  onFilterChange?: CategoryFiltersProps["onFilterChange"];
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="border-b border-border py-4">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between text-sm font-medium text-foreground hover:text-primary transition-colors"
        aria-expanded={expanded}
      >
        {group.name}
        {expanded ? (
          <ChevronUp className="size-4" aria-hidden="true" />
        ) : (
          <ChevronDown className="size-4" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div className="mt-4 space-y-3">
          {group.type === "checkbox" &&
            group.options.map((option) => (
              <div key={option.value} className="flex items-center gap-2.5">
                <Checkbox
                  id={`filter-${group.id}-${option.value}`}
                  checked={option.checked ?? false}
                  onCheckedChange={(v) =>
                    onFilterChange?.(group.id, option.value, v === true)
                  }
                />
                <Label
                  htmlFor={`filter-${group.id}-${option.value}`}
                  className="flex-1 text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                >
                  {option.label}
                  {option.count !== undefined && (
                    <span className="ml-1 text-muted-foreground/60">({option.count})</span>
                  )}
                </Label>
              </div>
            ))}

          {group.type === "radio" &&
            group.options.map((option) => (
              <div key={option.value} className="flex items-center gap-2.5">
                <input
                  type="radio"
                  id={`filter-${group.id}-${option.value}`}
                  name={`filter-${group.id}`}
                  value={option.value}
                  checked={option.checked ?? false}
                  onChange={() => onFilterChange?.(group.id, option.value, true)}
                  className="size-4 border-border text-primary focus:ring-primary"
                />
                <Label
                  htmlFor={`filter-${group.id}-${option.value}`}
                  className="flex-1 text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                >
                  {option.label}
                  {option.count !== undefined && (
                    <span className="ml-1 text-muted-foreground/60">({option.count})</span>
                  )}
                </Label>
              </div>
            ))}

          {group.type === "color" && (
            <div className="flex flex-wrap gap-2" role="group" aria-label={`${group.name} options`}>
              {group.options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onFilterChange?.(group.id, option.value, !option.checked)}
                  className={cn(
                    "size-8 rounded-full border-2 transition-all focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                    option.checked
                      ? "border-primary scale-110 ring-2 ring-primary ring-offset-2"
                      : "border-transparent hover:border-border",
                  )}
                  style={{ backgroundColor: option.value }}
                  aria-label={`${option.label}${option.checked ? " (selected)" : ""}`}
                  aria-pressed={option.checked}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Filter panels list ─────────────────────────────────────────────────
function FilterPanelList({
  filters,
  onFilterChange,
}: Pick<CategoryFiltersProps, "filters" | "onFilterChange">) {
  return (
    <div className="divide-y divide-transparent">
      {filters.map((group) => (
        <FilterGroupPanel
          key={group.id}
          group={group}
          onFilterChange={onFilterChange}
        />
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// FilterSidebar – permanent desktop sidebar
// ═══════════════════════════════════════════════════════════════════════

/**
 * FilterSidebar
 *
 * Permanent left-side filter panel for desktop category pages.
 * Pairs with FilterMobileDrawer for responsive layouts.
 */
export function FilterSidebar({
  filters,
  activeFilters = [],
  resultCount,
  sortOptions = [],
  currentSort,
  onFilterChange,
  onClearFilter,
  onClearAll,
  onSortChange,
}: CategoryFiltersProps) {
  return (
    <aside className="hidden lg:block w-64 shrink-0" aria-label="Product filters">
      <div className="sticky top-24">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
            Filters
          </h2>
          {resultCount !== undefined && (
            <span className="text-sm text-muted-foreground">
              {resultCount} result{resultCount !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        <ActiveFiltersBar
          activeFilters={activeFilters}
          onClearFilter={onClearFilter}
          onClearAll={onClearAll}
        />

        <FilterPanelList filters={filters} onFilterChange={onFilterChange} />
      </div>
    </aside>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// FilterMobileDrawer – sheet for mobile/tablet
// ═══════════════════════════════════════════════════════════════════════

/**
 * FilterMobileDrawer
 *
 * Full-screen mobile filter sheet, triggered by a "Filters" button.
 * Pairs with FilterSidebar in a responsive layout.
 */
export function FilterMobileDrawer({
  filters,
  activeFilters = [],
  resultCount,
  sortOptions = [],
  currentSort,
  onFilterChange,
  onClearFilter,
  onClearAll,
  onSortChange,
}: CategoryFiltersProps) {
  const activeCount = (activeFilters ?? []).length;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="lg:hidden gap-2">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Filters
          {activeCount > 0 && (
            <span className="ml-1 rounded-full bg-primary size-5 text-xs font-bold text-primary-foreground flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </Button>
      </SheetTrigger>

      <SheetContent side="left" className="flex flex-col p-0 w-full max-w-xs">
        <SheetHeader className="px-4 py-4 border-b border-border">
          <SheetTitle className="text-base font-semibold text-foreground flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
            Filters
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1 px-4 py-2">
          <ActiveFiltersBar
            activeFilters={activeFilters}
            onClearFilter={onClearFilter}
            onClearAll={onClearAll}
          />
          <FilterPanelList filters={filters} onFilterChange={onFilterChange} />
        </ScrollArea>

        {resultCount !== undefined && (
          <div className="border-t border-border px-4 py-4">
            <span className="text-sm text-muted-foreground">
              {resultCount} result{resultCount !== 1 ? "s" : ""}
            </span>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// CategoryFiltersBar – combined sort + mobile filter button
// ═══════════════════════════════════════════════════════════════════════

/**
 * CategoryFiltersBar
 *
 * Top bar with combined mobile filter button + sort.
 * Should sit above the product grid alongside FilterSidebar.
 */
export function CategoryFiltersBar({
  filters,
  activeFilters,
  resultCount,
  sortOptions,
  currentSort,
  onFilterChange,
  onClearFilter,
  onClearAll,
  onSortChange,
}: CategoryFiltersProps) {
  return (
    <div className="flex items-center justify-between gap-3 pb-4 border-b border-border">
      {/* Left: result count + mobile filters */}
      <div className="flex items-center gap-3">
        {resultCount !== undefined && (
          <p className="text-sm text-muted-foreground hidden sm:block">
            {resultCount} {resultCount === 1 ? "result" : "results"}
          </p>
        )}
        <FilterMobileDrawer
          filters={filters}
          activeFilters={activeFilters}
          resultCount={resultCount}
          sortOptions={sortOptions}
          currentSort={currentSort}
          onFilterChange={onFilterChange}
          onClearFilter={onClearFilter}
          onClearAll={onClearAll}
          onSortChange={onSortChange}
        />
      </div>

      {/* Right: sort */}
      {sortOptions && sortOptions.length > 0 && (
        <SortDropdown
          sortOptions={sortOptions}
          currentSort={currentSort}
          onSortChange={onSortChange}
        />
      )}
    </div>
  );
}

export type { CategoryFiltersProps, FilterGroup, ActiveFilter };
