"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ChevronDown, X } from "lucide-react";

export interface FilterState {
  sizes: string[];
  colors: string[];
  priceRange: [number, number];
  brands: string[];
  sortBy: string;
}

interface MenCategoryFilterProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  availableBrands?: string[];
  className?: string;
}

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const COLORS = [
  { name: "Black", hex: "#000000" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Navy", hex: "#001f3f" },
  { name: "Gray", hex: "#808080" },
  { name: "Brown", hex: "#8B4513" },
  { name: "Beige", hex: "#F5F5DC" },
];
const SORT_OPTIONS = [
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest First" },
  { value: "popular", label: "Most Popular" },
];

/**
 * Comprehensive filter sidebar for Men's category
 * Features: size, color, price range, brand filters, and sorting
 */
export function MenCategoryFilter({
  filters,
  onFiltersChange,
  availableBrands = [],
  className,
}: MenCategoryFilterProps) {
  const [openSections, setOpenSections] = useState({
    size: true,
    color: true,
    price: true,
    brand: true,
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const handleSizeToggle = (size: string) => {
    const newSizes = filters.sizes.includes(size)
      ? filters.sizes.filter((s) => s !== size)
      : [...filters.sizes, size];
    onFiltersChange({ ...filters, sizes: newSizes });
  };

  const handleColorToggle = (color: string) => {
    const newColors = filters.colors.includes(color)
      ? filters.colors.filter((c) => c !== color)
      : [...filters.colors, color];
    onFiltersChange({ ...filters, colors: newColors });
  };

  const handlePriceChange = (value: number[]) => {
    onFiltersChange({ ...filters, priceRange: [value[0], value[1]] });
  };

  const handleBrandToggle = (brand: string) => {
    const newBrands = filters.brands.includes(brand)
      ? filters.brands.filter((b) => b !== brand)
      : [...filters.brands, brand];
    onFiltersChange({ ...filters, brands: newBrands });
  };

  const handleSortChange = (value: string) => {
    onFiltersChange({ ...filters, sortBy: value });
  };

  const handleClearFilters = () => {
    onFiltersChange({
      sizes: [],
      colors: [],
      priceRange: [0, 500],
      brands: [],
      sortBy: "newest",
    });
  };

  const hasActiveFilters =
    filters.sizes.length > 0 ||
    filters.colors.length > 0 ||
    filters.brands.length > 0 ||
    filters.priceRange[0] > 0 ||
    filters.priceRange[1] < 500;

  return (
    <Card className={cn("p-4 space-y-6", className)}>
      {/* Header with Clear Filters */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Filters</h2>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearFilters}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4 mr-1" />
            Clear All
          </Button>
        )}
      </div>

      {/* Sort By */}
      <div className="space-y-3">
        <Label htmlFor="sort-select" className="text-sm font-medium">
          Sort By
        </Label>
        <Select value={filters.sortBy} onValueChange={handleSortChange}>
          <SelectTrigger id="sort-select">
            <SelectValue placeholder="Select sorting" />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Size Filter */}
      <Collapsible open={openSections.size} onOpenChange={() => toggleSection("size")}>
        <CollapsibleTrigger className="flex items-center justify-between w-full py-2 hover:text-primary transition-colors">
          <span className="font-medium">Size</span>
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform",
              openSections.size && "rotate-180"
            )}
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 pt-3">
          <div className="grid grid-cols-3 gap-2">
            {SIZES.map((size) => {
              const isChecked = filters.sizes.includes(size);
              return (
                <button
                  key={size}
                  onClick={() => handleSizeToggle(size)}
                  className={cn(
                    "px-3 py-2 text-sm font-medium rounded-md border-2 transition-all",
                    isChecked
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:border-primary"
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Color Filter */}
      <Collapsible open={openSections.color} onOpenChange={() => toggleSection("color")}>
        <CollapsibleTrigger className="flex items-center justify-between w-full py-2 hover:text-primary transition-colors">
          <span className="font-medium">Color</span>
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform",
              openSections.color && "rotate-180"
            )}
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 pt-3">
          <div className="grid grid-cols-4 gap-3">
            {COLORS.map((color) => {
              const isChecked = filters.colors.includes(color.name);
              return (
                <button
                  key={color.name}
                  onClick={() => handleColorToggle(color.name)}
                  className={cn(
                    "relative w-10 h-10 rounded-full border-2 transition-all",
                    isChecked
                      ? "border-primary ring-2 ring-primary ring-offset-2"
                      : "border-gray-300 hover:border-primary"
                  )}
                  style={{ backgroundColor: color.hex }}
                  aria-label={color.name}
                  title={color.name}
                >
                  {color.hex === "#FFFFFF" && (
                    <span className="absolute inset-0 border border-gray-200 rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Price Range Filter */}
      <Collapsible open={openSections.price} onOpenChange={() => toggleSection("price")}>
        <CollapsibleTrigger className="flex items-center justify-between w-full py-2 hover:text-primary transition-colors">
          <span className="font-medium">Price Range</span>
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform",
              openSections.price && "rotate-180"
            )}
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 pt-3">
          <Slider
            min={0}
            max={500}
            step={10}
            value={filters.priceRange}
            onValueChange={handlePriceChange}
            className="w-full"
          />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>${filters.priceRange[0]}</span>
            <span>${filters.priceRange[1]}</span>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Brand Filter */}
      {availableBrands.length > 0 && (
        <Collapsible open={openSections.brand} onOpenChange={() => toggleSection("brand")}>
          <CollapsibleTrigger className="flex items-center justify-between w-full py-2 hover:text-primary transition-colors">
            <span className="font-medium">Brand</span>
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform",
                openSections.brand && "rotate-180"
              )}
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-3 pt-3">
            {availableBrands.map((brand) => (
              <div key={brand} className="flex items-center space-x-2">
                <Checkbox
                  id={`brand-${brand}`}
                  checked={filters.brands.includes(brand)}
                  onCheckedChange={() => handleBrandToggle(brand)}
                />
                <Label
                  htmlFor={`brand-${brand}`}
                  className="text-sm font-normal cursor-pointer"
                >
                  {brand}
                </Label>
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}
    </Card>
  );
}
