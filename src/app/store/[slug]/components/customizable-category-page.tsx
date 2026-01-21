"use client";

/**
 * Customizable Category Page Components
 * 
 * These components render category pages based on the vendor's
 * customization settings from the website builder.
 */

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type {
  CategoryPageConfig,
  CategoryHeroConfig,
  CategoryFilterConfig,
  CategoryProductCardConfig,
  CategoryGridConfig,
  QuickViewConfig,
} from "@/lib/storefront/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ChevronRight,
  Filter,
  Grid3X3,
  List,
  Heart,
  Eye,
  ShoppingCart,
  X,
  Star,
  Ruler,
  Share2,
  ChevronLeft,
} from "lucide-react";

// ============================================================================
// TYPES
// ============================================================================

export interface CategoryData {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  parentId?: string | null;
}

export interface SubcategoryData {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  productCount: number;
}

export interface ProductData {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  thumbnailUrl?: string | null;
  images?: string[];
  brand?: { name: string } | null;
  rating?: number;
  reviewCount?: number;
  variants?: { size?: string; color?: string; stock: number }[];
  description?: string | null;
  isFeatured?: boolean;
  badges?: string[];
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface FilterState {
  priceRange: [number, number];
  sizes: string[];
  colors: string[];
  brands: string[];
  rating?: number;
}

// ============================================================================
// CATEGORY HERO COMPONENT
// ============================================================================

interface CategoryHeroProps {
  config: CategoryHeroConfig;
  category: CategoryData;
  subcategories: SubcategoryData[];
  productCount: number;
  storeSlug: string;
  breadcrumbs: BreadcrumbItem[];
}

export function CategoryHero({
  config,
  category,
  subcategories,
  productCount,
  storeSlug,
  breadcrumbs,
}: CategoryHeroProps) {
  if (!config.enabled) return null;

  const heightClass = {
    sm: "min-h-[200px]",
    md: "min-h-[300px]",
    lg: "min-h-[400px]",
  }[config.height];

  const alignmentClass = {
    left: "text-left items-start",
    center: "text-center items-center",
    right: "text-right items-end",
  }[config.textAlignment];

  return (
    <div className={cn("relative overflow-hidden", heightClass)}>
      {/* Background Image */}
      {config.showImage && category.image && (
        <div className="absolute inset-0">
          <Image
            src={category.image}
            alt={category.name}
            fill
            className="object-cover"
            priority
            unoptimized
          />
          <div
            className="absolute inset-0 bg-black"
            style={{ opacity: config.overlayOpacity / 100 }}
          />
        </div>
      )}

      {/* Gradient Background (if no image or gradient style) */}
      {config.style === "gradient" && !category.image && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" />
      )}

      {/* Content */}
      <div
        className={cn(
          "relative z-10 container mx-auto px-4 py-8 h-full flex flex-col justify-center",
          alignmentClass
        )}
      >
        {/* Breadcrumb */}
        {config.showBreadcrumb && breadcrumbs.length > 0 && (
          <nav className="flex items-center gap-2 text-sm text-white/80 mb-4">
            {breadcrumbs.map((item, index) => (
              <span key={index} className="flex items-center gap-2">
                {index > 0 && <ChevronRight className="h-4 w-4" />}
                {item.href ? (
                  <Link href={item.href} className="hover:text-white transition-colors">
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-white font-medium">{item.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}

        {/* Title */}
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-2">
          {category.name}
        </h1>

        {/* Description */}
        {config.showDescription && category.description && (
          <p className="text-lg text-white/80 max-w-2xl mb-4">
            {category.description}
          </p>
        )}

        {/* Product Count */}
        {config.showProductCount && (
          <p className="text-sm text-white/60">
            {productCount} {productCount === 1 ? "product" : "products"}
          </p>
        )}

        {/* Subcategories */}
        {config.showSubcategories && subcategories.length > 0 && (
          <div className="mt-6">
            <SubcategoryDisplay
              subcategories={subcategories}
              storeSlug={storeSlug}
              style={config.subcategoryStyle}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SUBCATEGORY DISPLAY
// ============================================================================

interface SubcategoryDisplayProps {
  subcategories: SubcategoryData[];
  storeSlug: string;
  style: CategoryHeroConfig["subcategoryStyle"];
}

function SubcategoryDisplay({ subcategories, storeSlug, style }: SubcategoryDisplayProps) {
  if (style === "pills") {
    return (
      <div className="flex flex-wrap gap-2">
        {subcategories.map((sub) => (
          <Link
            key={sub.id}
            href={`/store/${storeSlug}/categories/${sub.slug}`}
          >
            <Badge
              variant="secondary"
              className="px-4 py-2 text-sm bg-white/10 hover:bg-white/20 text-white border-white/20 transition-colors cursor-pointer"
            >
              {sub.name}
              <span className="ml-2 text-white/60">({sub.productCount})</span>
            </Badge>
          </Link>
        ))}
      </div>
    );
  }

  if (style === "links") {
    return (
      <div className="flex flex-wrap gap-4">
        {subcategories.map((sub) => (
          <Link
            key={sub.id}
            href={`/store/${storeSlug}/categories/${sub.slug}`}
            className="text-white/80 hover:text-white underline underline-offset-4 transition-colors"
          >
            {sub.name}
          </Link>
        ))}
      </div>
    );
  }

  // Cards (default)
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {subcategories.slice(0, 5).map((sub) => (
        <Link
          key={sub.id}
          href={`/store/${storeSlug}/categories/${sub.slug}`}
          className="group"
        >
          <Card className="overflow-hidden bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/20 transition-colors">
            {sub.image && (
              <div className="aspect-square relative">
                <Image
                  src={sub.image}
                  alt={sub.name}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  unoptimized
                />
              </div>
            )}
            <CardContent className="p-3 text-center">
              <p className="text-white font-medium truncate">{sub.name}</p>
              <p className="text-white/60 text-xs">{sub.productCount} items</p>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

// ============================================================================
// PRODUCT FILTERS COMPONENT
// ============================================================================

interface ProductFiltersProps {
  config: CategoryFilterConfig;
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  availableSizes: string[];
  availableColors: { name: string; hex?: string }[];
  availableBrands: string[];
  priceRange: { min: number; max: number };
  isMobile?: boolean;
}

export function ProductFilters({
  config,
  filters,
  onFiltersChange,
  availableSizes,
  availableColors,
  availableBrands,
  priceRange,
  isMobile = false,
}: ProductFiltersProps) {
  if (!config.enabled) return null;

  const filterContent = (
    <div className="space-y-6">
      {/* Price Filter */}
      {config.priceFilter.enabled && (
        <Accordion type="single" collapsible defaultValue="price">
          <AccordionItem value="price" className="border-b">
            <AccordionTrigger className="text-sm font-medium">
              Price Range
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pt-4">
              {config.priceFilter.showSlider && (
                <Slider
                  value={filters.priceRange}
                  onValueChange={(value) =>
                    onFiltersChange({ ...filters, priceRange: value as [number, number] })
                  }
                  min={priceRange.min}
                  max={priceRange.max}
                  step={1}
                  className="w-full"
                />
              )}
              {config.priceFilter.showInputs && (
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    placeholder="Min"
                    value={filters.priceRange[0]}
                    onChange={(e) =>
                      onFiltersChange({
                        ...filters,
                        priceRange: [Number(e.target.value), filters.priceRange[1]],
                      })
                    }
                    className="w-24"
                  />
                  <span className="text-muted-foreground">to</span>
                  <Input
                    type="number"
                    placeholder="Max"
                    value={filters.priceRange[1]}
                    onChange={(e) =>
                      onFiltersChange({
                        ...filters,
                        priceRange: [filters.priceRange[0], Number(e.target.value)],
                      })
                    }
                    className="w-24"
                  />
                </div>
              )}
              {config.priceFilter.presetRanges && (
                <div className="space-y-2">
                  {config.priceFilter.presetRanges.map((range, i) => (
                    <Button
                      key={i}
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start text-sm"
                      onClick={() =>
                        onFiltersChange({
                          ...filters,
                          priceRange: [range.min, range.max === Infinity ? priceRange.max : range.max],
                        })
                      }
                    >
                      {range.label}
                    </Button>
                  ))}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}

      {/* Size Filter */}
      {config.sizeFilter.enabled && availableSizes.length > 0 && (
        <Accordion type="single" collapsible defaultValue="size">
          <AccordionItem value="size" className="border-b">
            <AccordionTrigger className="text-sm font-medium">
              Size
            </AccordionTrigger>
            <AccordionContent className="pt-4">
              {config.sizeFilter.displayStyle === "chips" ? (
                <div className="flex flex-wrap gap-2">
                  {availableSizes.map((size) => (
                    <Button
                      key={size}
                      variant={filters.sizes.includes(size) ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        const newSizes = filters.sizes.includes(size)
                          ? filters.sizes.filter((s) => s !== size)
                          : [...filters.sizes, size];
                        onFiltersChange({ ...filters, sizes: newSizes });
                      }}
                    >
                      {size}
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {availableSizes.map((size) => (
                    <div key={size} className="flex items-center space-x-2">
                      <Checkbox
                        id={`size-${size}`}
                        checked={filters.sizes.includes(size)}
                        onCheckedChange={(checked) => {
                          const newSizes = checked
                            ? [...filters.sizes, size]
                            : filters.sizes.filter((s) => s !== size);
                          onFiltersChange({ ...filters, sizes: newSizes });
                        }}
                      />
                      <Label htmlFor={`size-${size}`}>{size}</Label>
                    </div>
                  ))}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}

      {/* Color Filter */}
      {config.colorFilter.enabled && availableColors.length > 0 && (
        <Accordion type="single" collapsible defaultValue="color">
          <AccordionItem value="color" className="border-b">
            <AccordionTrigger className="text-sm font-medium">
              Color
            </AccordionTrigger>
            <AccordionContent className="pt-4">
              {config.colorFilter.displayStyle === "swatches" ? (
                <div className="flex flex-wrap gap-2">
                  {availableColors.map((color) => (
                    <button
                      key={color.name}
                      className={cn(
                        "w-8 h-8 rounded-full border-2 transition-all",
                        filters.colors.includes(color.name)
                          ? "border-primary ring-2 ring-primary ring-offset-2"
                          : "border-gray-300"
                      )}
                      style={{ backgroundColor: color.hex || color.name }}
                      onClick={() => {
                        const newColors = filters.colors.includes(color.name)
                          ? filters.colors.filter((c) => c !== color.name)
                          : [...filters.colors, color.name];
                        onFiltersChange({ ...filters, colors: newColors });
                      }}
                      title={color.name}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {availableColors.map((color) => (
                    <div key={color.name} className="flex items-center space-x-2">
                      <Checkbox
                        id={`color-${color.name}`}
                        checked={filters.colors.includes(color.name)}
                        onCheckedChange={(checked) => {
                          const newColors = checked
                            ? [...filters.colors, color.name]
                            : filters.colors.filter((c) => c !== color.name);
                          onFiltersChange({ ...filters, colors: newColors });
                        }}
                      />
                      <Label htmlFor={`color-${color.name}`} className="flex items-center gap-2">
                        {color.hex && (
                          <span
                            className="w-4 h-4 rounded-full border"
                            style={{ backgroundColor: color.hex }}
                          />
                        )}
                        {color.name}
                      </Label>
                    </div>
                  ))}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}

      {/* Brand Filter */}
      {config.brandFilter.enabled && availableBrands.length > 0 && (
        <Accordion type="single" collapsible defaultValue="brand">
          <AccordionItem value="brand" className="border-b">
            <AccordionTrigger className="text-sm font-medium">
              Brand
            </AccordionTrigger>
            <AccordionContent className="pt-4">
              <div className="space-y-2">
                {availableBrands.map((brand) => (
                  <div key={brand} className="flex items-center space-x-2">
                    <Checkbox
                      id={`brand-${brand}`}
                      checked={filters.brands.includes(brand)}
                      onCheckedChange={(checked) => {
                        const newBrands = checked
                          ? [...filters.brands, brand]
                          : filters.brands.filter((b) => b !== brand);
                        onFiltersChange({ ...filters, brands: newBrands });
                      }}
                    />
                    <Label htmlFor={`brand-${brand}`}>{brand}</Label>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}

      {/* Clear Filters */}
      {(filters.sizes.length > 0 ||
        filters.colors.length > 0 ||
        filters.brands.length > 0) && (
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() =>
            onFiltersChange({
              priceRange: [priceRange.min, priceRange.max],
              sizes: [],
              colors: [],
              brands: [],
            })
          }
        >
          <X className="h-4 w-4 mr-2" />
          Clear All Filters
        </Button>
      )}
    </div>
  );

  if (isMobile || config.displayStyle === "drawer") {
    return (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" className="gap-2">
            <Filter className="h-4 w-4" />
            Filters
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-80">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="mt-6">{filterContent}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return <div className="w-64 shrink-0">{filterContent}</div>;
}

// ============================================================================
// PRODUCT CARD COMPONENT
// ============================================================================

interface ProductCardProps {
  config: CategoryProductCardConfig;
  product: ProductData;
  storeSlug: string;
  onQuickView?: (product: ProductData) => void;
  onAddToWishlist?: (product: ProductData) => void;
  onAddToCart?: (product: ProductData) => void;
}

export function ProductCard({
  config,
  product,
  storeSlug,
  onQuickView,
  onAddToWishlist,
  onAddToCart,
}: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const aspectRatioClass = {
    "1:1": "aspect-square",
    "4:3": "aspect-4/3",
    "3:4": "aspect-3/4",
    "16:9": "aspect-video",
  }[config.imageAspectRatio];

  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : null;

  return (
    <Card
      className="group overflow-hidden border hover:shadow-lg transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Container */}
      <div className={cn("relative overflow-hidden bg-muted", aspectRatioClass)}>
        <Link href={`/store/${storeSlug}/products/${product.slug}`}>
          <Image
            src={product.thumbnailUrl || "/placeholder-product.jpg"}
            alt={product.name}
            fill
            className={cn(
              "object-cover transition-transform duration-500",
              config.hoverEffect === "zoom" && isHovered && "scale-110"
            )}
            unoptimized
          />
          {/* Second Image on Hover */}
          {config.hoverEffect === "slide" &&
            product.images &&
            product.images[1] && (
              <Image
                src={product.images[1]}
                alt={product.name}
                fill
                className={cn(
                  "object-cover absolute inset-0 transition-opacity duration-500",
                  isHovered ? "opacity-100" : "opacity-0"
                )}
                unoptimized
              />
            )}
        </Link>

        {/* Badges */}
        {config.showBadges && (
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {product.isFeatured && (
              <Badge variant="default" className="text-xs">
                Featured
              </Badge>
            )}
            {discount && (
              <Badge variant="destructive" className="text-xs">
                -{discount}%
              </Badge>
            )}
            {product.badges?.map((badge) => (
              <Badge key={badge} variant="secondary" className="text-xs">
                {badge}
              </Badge>
            ))}
          </div>
        )}

        {/* Quick Actions */}
        <div
          className={cn(
            "absolute top-2 right-2 flex flex-col gap-2 transition-opacity duration-300",
            isHovered || config.hoverEffect === "overlay" ? "opacity-100" : "opacity-0"
          )}
        >
          {config.showWishlist && (
            <Button
              variant="secondary"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={(e) => {
                e.preventDefault();
                onAddToWishlist?.(product);
              }}
            >
              <Heart className="h-4 w-4" />
            </Button>
          )}
          {config.showQuickView && (
            <Button
              variant="secondary"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={(e) => {
                e.preventDefault();
                onQuickView?.(product);
              }}
            >
              <Eye className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Add to Cart Button (Overlay) */}
        {config.showAddToCart && config.hoverEffect === "overlay" && (
          <div
            className={cn(
              "absolute bottom-0 inset-x-0 p-3 bg-black/60 backdrop-blur-sm transition-all duration-300",
              isHovered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-full"
            )}
          >
            <Button
              className="w-full"
              size="sm"
              onClick={(e) => {
                e.preventDefault();
                onAddToCart?.(product);
              }}
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              Add to Cart
            </Button>
          </div>
        )}
      </div>

      {/* Product Info */}
      <CardContent className="p-4">
        {/* Brand */}
        {config.showBrand && product.brand && (
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
            {product.brand.name}
          </p>
        )}

        {/* Name */}
        <Link href={`/store/${storeSlug}/products/${product.slug}`}>
          <h3 className="font-medium text-sm sm:text-base line-clamp-2 hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Rating */}
        {config.showRating && product.rating !== undefined && (
          <div className="flex items-center gap-1 mt-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={cn(
                  "h-3 w-3",
                  i < Math.round(product.rating!)
                    ? "text-yellow-400 fill-yellow-400"
                    : "text-gray-300"
                )}
              />
            ))}
            {product.reviewCount !== undefined && (
              <span className="text-xs text-muted-foreground ml-1">
                ({product.reviewCount})
              </span>
            )}
          </div>
        )}

        {/* Price */}
        <div className="flex items-baseline gap-2 mt-2">
          <span className="font-bold text-lg">
            ${product.price.toFixed(2)}
          </span>
          {config.showComparePrice && product.compareAtPrice && (
            <span className="text-sm text-muted-foreground line-through">
              ${product.compareAtPrice.toFixed(2)}
            </span>
          )}
        </div>

        {/* Add to Cart (Below info) */}
        {config.showAddToCart && config.hoverEffect !== "overlay" && (
          <Button
            className="w-full mt-3"
            size="sm"
            onClick={() => onAddToCart?.(product)}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            Add to Cart
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// PRODUCT GRID COMPONENT
// ============================================================================

interface ProductGridProps {
  config: CategoryGridConfig;
  cardConfig: CategoryProductCardConfig;
  products: ProductData[];
  storeSlug: string;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  onQuickView?: (product: ProductData) => void;
  onAddToWishlist?: (product: ProductData) => void;
  onAddToCart?: (product: ProductData) => void;
  onSortChange?: (sortId: string) => void;
  currentSort?: string;
}

export function ProductGrid({
  config,
  cardConfig,
  products,
  storeSlug,
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  onQuickView,
  onAddToWishlist,
  onAddToCart,
  onSortChange,
  currentSort,
}: ProductGridProps) {
  const gridColumns = {
    1: "grid-cols-1",
    2: "grid-cols-2",
    3: "grid-cols-3",
    4: "grid-cols-4",
    5: "grid-cols-5",
    6: "grid-cols-6",
  };

  const gapClass = {
    sm: "gap-3",
    md: "gap-4",
    lg: "gap-6",
  }[config.gap];

  const enabledSortOptions = config.sortOptions.filter((opt) => opt.enabled);

  return (
    <div className="space-y-6">
      {/* Sort & View Controls */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {products.length} {products.length === 1 ? "product" : "products"}
        </p>

        <div className="flex items-center gap-4">
          {/* Layout Toggle */}
          {config.layout !== "masonry" && (
            <div className="flex items-center border rounded-md">
              <Button
                variant={config.layout === "grid" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8 rounded-none"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={config.layout === "list" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8 rounded-none"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Sort Dropdown */}
          {enabledSortOptions.length > 0 && (
            <Select
              value={currentSort || config.defaultSort}
              onValueChange={onSortChange}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                {enabledSortOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Products Grid */}
      <div
        className={cn(
          "grid",
          gridColumns[config.columns.mobile as keyof typeof gridColumns],
          `sm:${gridColumns[config.columns.tablet as keyof typeof gridColumns]}`,
          `lg:${gridColumns[config.columns.desktop as keyof typeof gridColumns]}`,
          gapClass
        )}
        style={{
          gridTemplateColumns: `repeat(${config.columns.mobile}, minmax(0, 1fr))`,
        }}
      >
        {products.map((product) => (
          <ProductCard
            key={product.id}
            config={cardConfig}
            product={product}
            storeSlug={storeSlug}
            onQuickView={onQuickView}
            onAddToWishlist={onAddToWishlist}
            onAddToCart={onAddToCart}
          />
        ))}
      </div>

      {/* Pagination */}
      {config.showPagination && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {config.paginationStyle === "numbers" && (
            <>
              <Button
                variant="outline"
                size="icon"
                disabled={currentPage === 1}
                onClick={() => onPageChange?.(currentPage - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {[...Array(totalPages)].map((_, i) => (
                <Button
                  key={i}
                  variant={currentPage === i + 1 ? "default" : "outline"}
                  size="icon"
                  onClick={() => onPageChange?.(i + 1)}
                >
                  {i + 1}
                </Button>
              ))}

              <Button
                variant="outline"
                size="icon"
                disabled={currentPage === totalPages}
                onClick={() => onPageChange?.(currentPage + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}

          {config.paginationStyle === "loadMore" && currentPage < totalPages && (
            <Button
              variant="outline"
              onClick={() => onPageChange?.(currentPage + 1)}
            >
              Load More Products
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// QUICK VIEW MODAL COMPONENT
// ============================================================================

interface QuickViewModalProps {
  config: QuickViewConfig;
  product: ProductData | null;
  storeSlug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddToCart?: (product: ProductData) => void;
  onAddToWishlist?: (product: ProductData) => void;
}

export function QuickViewModal({
  config,
  product,
  storeSlug,
  open,
  onOpenChange,
  onAddToCart,
  onAddToWishlist,
}: QuickViewModalProps) {
  const [selectedImage, setSelectedImage] = useState(0);

  if (!config.enabled || !product) return null;

  const images = product.images?.length
    ? product.images
    : product.thumbnailUrl
    ? [product.thumbnailUrl]
    : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="sr-only">{product.name}</DialogTitle>
        </DialogHeader>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Images */}
          {config.showImages && images.length > 0 && (
            <div className="space-y-4">
              <div className="aspect-square relative rounded-lg overflow-hidden bg-muted">
                <Image
                  src={images[selectedImage]}
                  alt={product.name}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {images.map((img, i) => (
                    <button
                      key={i}
                      className={cn(
                        "w-16 h-16 rounded-md overflow-hidden border-2 transition-colors shrink-0",
                        selectedImage === i
                          ? "border-primary"
                          : "border-transparent hover:border-gray-300"
                      )}
                      onClick={() => setSelectedImage(i)}
                    >
                      <Image
                        src={img}
                        alt=""
                        width={64}
                        height={64}
                        className="object-cover w-full h-full"
                        unoptimized
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Info */}
          <div className="space-y-4">
            {product.brand && (
              <p className="text-sm text-muted-foreground uppercase tracking-wide">
                {product.brand.name}
              </p>
            )}

            <h2 className="text-2xl font-bold">{product.name}</h2>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-bold">
                ${product.price.toFixed(2)}
              </span>
              {product.compareAtPrice && (
                <span className="text-lg text-muted-foreground line-through">
                  ${product.compareAtPrice.toFixed(2)}
                </span>
              )}
            </div>

            {/* Description */}
            {config.showDescription && product.description && (
              <p className="text-muted-foreground">{product.description}</p>
            )}

            {/* Variants */}
            {config.showVariants && product.variants && product.variants.length > 0 && (
              <div className="space-y-4">
                {/* Size selector would go here */}
                {/* Color selector would go here */}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              {config.showAddToCart && (
                <Button
                  className="flex-1"
                  onClick={() => onAddToCart?.(product)}
                >
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  Add to Cart
                </Button>
              )}

              {config.showWishlist && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => onAddToWishlist?.(product)}
                >
                  <Heart className="h-4 w-4" />
                </Button>
              )}

              {config.showShare && (
                <Button variant="outline" size="icon">
                  <Share2 className="h-4 w-4" />
                </Button>
              )}
            </div>

            {/* View Full Details */}
            <Button variant="link" asChild className="p-0">
              <Link href={`/store/${storeSlug}/products/${product.slug}`}>
                View Full Details →
              </Link>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// SIZE GUIDE MODAL COMPONENT
// ============================================================================

interface SizeGuideModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customSizeChart?: {
    headers: string[];
    rows: string[][];
  };
}

export function SizeGuideModal({
  open,
  onOpenChange,
  customSizeChart,
}: SizeGuideModalProps) {
  const defaultChart = {
    headers: ["Size", "Chest (in)", "Waist (in)", "Hip (in)"],
    rows: [
      ["XS", "32-34", "26-28", "34-36"],
      ["S", "35-37", "29-31", "37-39"],
      ["M", "38-40", "32-34", "40-42"],
      ["L", "41-43", "35-37", "43-45"],
      ["XL", "44-46", "38-40", "46-48"],
      ["2XL", "47-49", "41-43", "49-51"],
    ],
  };

  const chart = customSizeChart || defaultChart;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Ruler className="h-5 w-5" />
            Size Guide
          </DialogTitle>
        </DialogHeader>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                {chart.headers.map((header, i) => (
                  <th key={i} className="px-4 py-3 text-left font-semibold">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chart.rows.map((row, i) => (
                <tr key={i} className="border-b">
                  {row.map((cell, j) => (
                    <td key={j} className="px-4 py-3">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-sm text-muted-foreground mt-4">
          Measurements are in inches. For the best fit, measure yourself and compare with the size chart above.
        </p>
      </DialogContent>
    </Dialog>
  );
}
