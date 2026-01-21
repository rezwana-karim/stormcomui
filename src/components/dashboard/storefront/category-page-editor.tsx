"use client";

/**
 * Category Page Editor Component
 * 
 * Editor for customizing category page layouts, filters, product cards,
 * grids, and other category-specific settings.
 */

import { useState } from "react";
import type {
  CategoryPageConfig,
  CategoryHeroConfig,
  CategoryFilterConfig,
  CategoryProductCardConfig,
  CategoryGridConfig,
  QuickViewConfig,
  SizeGuideConfig,
  CategoryFeaturedConfig,
  SortOption,
} from "@/lib/storefront/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Layout,
  Filter,
  Grid3X3,
  Eye,
  Ruler,
  Star,
  ImageIcon,
  Settings2,
  Search,
  GripVertical,
  Check,
  X,
} from "lucide-react";

interface CategoryPageEditorProps {
  config: CategoryPageConfig;
  onConfigChange: (config: CategoryPageConfig) => void;
}

export function CategoryPageEditor({
  config,
  onConfigChange,
}: CategoryPageEditorProps) {
  const [activeTab, setActiveTab] = useState("hero");

  const updateHero = (updates: Partial<CategoryHeroConfig>) => {
    onConfigChange({
      ...config,
      hero: { ...config.hero, ...updates },
    });
  };

  const updateFilters = (updates: Partial<CategoryFilterConfig>) => {
    onConfigChange({
      ...config,
      filters: { ...config.filters, ...updates },
    });
  };

  const updateProductCard = (updates: Partial<CategoryProductCardConfig>) => {
    onConfigChange({
      ...config,
      productCard: { ...config.productCard, ...updates },
    });
  };

  const updateGrid = (updates: Partial<CategoryGridConfig>) => {
    onConfigChange({
      ...config,
      grid: { ...config.grid, ...updates },
    });
  };

  const updateQuickView = (updates: Partial<QuickViewConfig>) => {
    onConfigChange({
      ...config,
      quickView: { ...config.quickView, ...updates },
    });
  };

  const updateSizeGuide = (updates: Partial<SizeGuideConfig>) => {
    onConfigChange({
      ...config,
      sizeGuide: { ...config.sizeGuide, ...updates },
    });
  };

  const updateFeatured = (updates: Partial<CategoryFeaturedConfig>) => {
    onConfigChange({
      ...config,
      featured: { ...config.featured, ...updates },
    });
  };

  const toggleSortOption = (sortId: string) => {
    const newSortOptions = config.grid.sortOptions.map((opt) =>
      opt.id === sortId ? { ...opt, enabled: !opt.enabled } : opt
    );
    updateGrid({ sortOptions: newSortOptions });
  };

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8 gap-1">
          <TabsTrigger value="hero" className="gap-1.5 text-xs sm:text-sm">
            <ImageIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Hero</span>
          </TabsTrigger>
          <TabsTrigger value="filters" className="gap-1.5 text-xs sm:text-sm">
            <Filter className="h-4 w-4" />
            <span className="hidden sm:inline">Filters</span>
          </TabsTrigger>
          <TabsTrigger value="grid" className="gap-1.5 text-xs sm:text-sm">
            <Grid3X3 className="h-4 w-4" />
            <span className="hidden sm:inline">Grid</span>
          </TabsTrigger>
          <TabsTrigger value="cards" className="gap-1.5 text-xs sm:text-sm">
            <Layout className="h-4 w-4" />
            <span className="hidden sm:inline">Cards</span>
          </TabsTrigger>
          <TabsTrigger value="quickview" className="gap-1.5 text-xs sm:text-sm">
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline">Quick View</span>
          </TabsTrigger>
          <TabsTrigger value="sizeguide" className="gap-1.5 text-xs sm:text-sm">
            <Ruler className="h-4 w-4" />
            <span className="hidden sm:inline">Size Guide</span>
          </TabsTrigger>
          <TabsTrigger value="featured" className="gap-1.5 text-xs sm:text-sm">
            <Star className="h-4 w-4" />
            <span className="hidden sm:inline">Featured</span>
          </TabsTrigger>
          <TabsTrigger value="seo" className="gap-1.5 text-xs sm:text-sm">
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">SEO</span>
          </TabsTrigger>
        </TabsList>

        {/* Hero Section Tab */}
        <TabsContent value="hero" className="mt-6 space-y-6">
          <HeroSection hero={config.hero} onHeroChange={updateHero} />
        </TabsContent>

        {/* Filters Tab */}
        <TabsContent value="filters" className="mt-6 space-y-6">
          <FiltersSection filters={config.filters} onFiltersChange={updateFilters} />
        </TabsContent>

        {/* Grid Tab */}
        <TabsContent value="grid" className="mt-6 space-y-6">
          <GridSection
            grid={config.grid}
            onGridChange={updateGrid}
            onToggleSortOption={toggleSortOption}
          />
        </TabsContent>

        {/* Product Cards Tab */}
        <TabsContent value="cards" className="mt-6 space-y-6">
          <ProductCardSection
            productCard={config.productCard}
            onProductCardChange={updateProductCard}
          />
        </TabsContent>

        {/* Quick View Tab */}
        <TabsContent value="quickview" className="mt-6 space-y-6">
          <QuickViewSection
            quickView={config.quickView}
            onQuickViewChange={updateQuickView}
          />
        </TabsContent>

        {/* Size Guide Tab */}
        <TabsContent value="sizeguide" className="mt-6 space-y-6">
          <SizeGuideSection
            sizeGuide={config.sizeGuide}
            onSizeGuideChange={updateSizeGuide}
          />
        </TabsContent>

        {/* Featured Tab */}
        <TabsContent value="featured" className="mt-6 space-y-6">
          <FeaturedSection
            featured={config.featured}
            onFeaturedChange={updateFeatured}
          />
        </TabsContent>

        {/* SEO Tab */}
        <TabsContent value="seo" className="mt-6 space-y-6">
          <SEOSection
            seo={config.seo}
            onSeoChange={(seo) => onConfigChange({ ...config, seo })}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============================================================================
// Hero Section Component
// ============================================================================

interface HeroSectionProps {
  hero: CategoryHeroConfig;
  onHeroChange: (updates: Partial<CategoryHeroConfig>) => void;
}

function HeroSection({ hero, onHeroChange }: HeroSectionProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Category Hero</CardTitle>
            <CardDescription>
              Configure the hero banner at the top of category pages
            </CardDescription>
          </div>
          <Switch
            checked={hero.enabled}
            onCheckedChange={(enabled) => onHeroChange({ enabled })}
          />
        </div>
      </CardHeader>
      {hero.enabled && (
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Hero Style</Label>
              <Select
                value={hero.style}
                onValueChange={(style: CategoryHeroConfig["style"]) =>
                  onHeroChange({ style })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="banner">Full Banner</SelectItem>
                  <SelectItem value="minimal">Minimal</SelectItem>
                  <SelectItem value="split">Split Layout</SelectItem>
                  <SelectItem value="gradient">Gradient Overlay</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Height</Label>
              <Select
                value={hero.height}
                onValueChange={(height: CategoryHeroConfig["height"]) =>
                  onHeroChange({ height })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sm">Small (200px)</SelectItem>
                  <SelectItem value="md">Medium (300px)</SelectItem>
                  <SelectItem value="lg">Large (400px)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Text Alignment</Label>
              <Select
                value={hero.textAlignment}
                onValueChange={(textAlignment: CategoryHeroConfig["textAlignment"]) =>
                  onHeroChange({ textAlignment })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="left">Left</SelectItem>
                  <SelectItem value="center">Center</SelectItem>
                  <SelectItem value="right">Right</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Subcategory Style</Label>
              <Select
                value={hero.subcategoryStyle}
                onValueChange={(subcategoryStyle: CategoryHeroConfig["subcategoryStyle"]) =>
                  onHeroChange({ subcategoryStyle })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cards">Cards</SelectItem>
                  <SelectItem value="pills">Pills</SelectItem>
                  <SelectItem value="links">Links</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Overlay Opacity: {hero.overlayOpacity}%</Label>
            <Slider
              value={[hero.overlayOpacity]}
              onValueChange={([value]) => onHeroChange({ overlayOpacity: value })}
              min={0}
              max={100}
              step={5}
            />
          </div>

          <Separator />

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="showImage"
                checked={hero.showImage}
                onCheckedChange={(showImage) => onHeroChange({ showImage })}
              />
              <Label htmlFor="showImage">Show Category Image</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="showBreadcrumb"
                checked={hero.showBreadcrumb}
                onCheckedChange={(showBreadcrumb) => onHeroChange({ showBreadcrumb })}
              />
              <Label htmlFor="showBreadcrumb">Show Breadcrumb</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="showProductCount"
                checked={hero.showProductCount}
                onCheckedChange={(showProductCount) => onHeroChange({ showProductCount })}
              />
              <Label htmlFor="showProductCount">Show Product Count</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="showDescription"
                checked={hero.showDescription}
                onCheckedChange={(showDescription) => onHeroChange({ showDescription })}
              />
              <Label htmlFor="showDescription">Show Description</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="showSubcategories"
                checked={hero.showSubcategories}
                onCheckedChange={(showSubcategories) => onHeroChange({ showSubcategories })}
              />
              <Label htmlFor="showSubcategories">Show Subcategories</Label>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ============================================================================
// Filters Section Component
// ============================================================================

interface FiltersSectionProps {
  filters: CategoryFilterConfig;
  onFiltersChange: (updates: Partial<CategoryFilterConfig>) => void;
}

function FiltersSection({ filters, onFiltersChange }: FiltersSectionProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Product Filters</CardTitle>
            <CardDescription>
              Configure filtering options for category pages
            </CardDescription>
          </div>
          <Switch
            checked={filters.enabled}
            onCheckedChange={(enabled) => onFiltersChange({ enabled })}
          />
        </div>
      </CardHeader>
      {filters.enabled && (
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Display Style</Label>
              <Select
                value={filters.displayStyle}
                onValueChange={(displayStyle: CategoryFilterConfig["displayStyle"]) =>
                  onFiltersChange({ displayStyle })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sidebar">Sidebar</SelectItem>
                  <SelectItem value="topbar">Top Bar</SelectItem>
                  <SelectItem value="drawer">Drawer (Mobile)</SelectItem>
                  <SelectItem value="modal">Modal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Position</Label>
              <Select
                value={filters.position}
                onValueChange={(position: CategoryFilterConfig["position"]) =>
                  onFiltersChange({ position })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="left">Left</SelectItem>
                  <SelectItem value="right">Right</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="collapsible"
                checked={filters.collapsible}
                onCheckedChange={(collapsible) => onFiltersChange({ collapsible })}
              />
              <Label htmlFor="collapsible">Collapsible Sections</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="showCount"
                checked={filters.showCount}
                onCheckedChange={(showCount) => onFiltersChange({ showCount })}
              />
              <Label htmlFor="showCount">Show Item Counts</Label>
            </div>
          </div>

          <Separator />

          <Accordion type="multiple" defaultValue={["price", "size", "color", "brand"]}>
            {/* Price Filter */}
            <AccordionItem value="price">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                  <span>Price Filter</span>
                  {filters.priceFilter.enabled && (
                    <Badge variant="secondary" className="text-xs">Enabled</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={filters.priceFilter.enabled}
                    onCheckedChange={(enabled) =>
                      onFiltersChange({
                        priceFilter: { ...filters.priceFilter, enabled },
                      })
                    }
                  />
                  <Label>Enable Price Filter</Label>
                </div>
                {filters.priceFilter.enabled && (
                  <div className="grid grid-cols-2 gap-4 pl-6">
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={filters.priceFilter.showSlider}
                        onCheckedChange={(showSlider) =>
                          onFiltersChange({
                            priceFilter: { ...filters.priceFilter, showSlider },
                          })
                        }
                      />
                      <Label>Show Price Slider</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={filters.priceFilter.showInputs}
                        onCheckedChange={(showInputs) =>
                          onFiltersChange({
                            priceFilter: { ...filters.priceFilter, showInputs },
                          })
                        }
                      />
                      <Label>Show Min/Max Inputs</Label>
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Size Filter */}
            <AccordionItem value="size">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                  <span>Size Filter</span>
                  {filters.sizeFilter.enabled && (
                    <Badge variant="secondary" className="text-xs">Enabled</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={filters.sizeFilter.enabled}
                    onCheckedChange={(enabled) =>
                      onFiltersChange({
                        sizeFilter: { ...filters.sizeFilter, enabled },
                      })
                    }
                  />
                  <Label>Enable Size Filter</Label>
                </div>
                {filters.sizeFilter.enabled && (
                  <div className="pl-6 space-y-4">
                    <div className="space-y-2">
                      <Label>Display Style</Label>
                      <Select
                        value={filters.sizeFilter.displayStyle}
                        onValueChange={(displayStyle: "chips" | "dropdown" | "checkboxes") =>
                          onFiltersChange({
                            sizeFilter: { ...filters.sizeFilter, displayStyle },
                          })
                        }
                      >
                        <SelectTrigger className="w-48">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="chips">Chips</SelectItem>
                          <SelectItem value="dropdown">Dropdown</SelectItem>
                          <SelectItem value="checkboxes">Checkboxes</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={filters.sizeFilter.showAvailableOnly}
                        onCheckedChange={(showAvailableOnly) =>
                          onFiltersChange({
                            sizeFilter: { ...filters.sizeFilter, showAvailableOnly },
                          })
                        }
                      />
                      <Label>Show Available Sizes Only</Label>
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Color Filter */}
            <AccordionItem value="color">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                  <span>Color Filter</span>
                  {filters.colorFilter.enabled && (
                    <Badge variant="secondary" className="text-xs">Enabled</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={filters.colorFilter.enabled}
                    onCheckedChange={(enabled) =>
                      onFiltersChange({
                        colorFilter: { ...filters.colorFilter, enabled },
                      })
                    }
                  />
                  <Label>Enable Color Filter</Label>
                </div>
                {filters.colorFilter.enabled && (
                  <div className="pl-6 space-y-4">
                    <div className="space-y-2">
                      <Label>Display Style</Label>
                      <Select
                        value={filters.colorFilter.displayStyle}
                        onValueChange={(displayStyle: "swatches" | "dropdown" | "checkboxes") =>
                          onFiltersChange({
                            colorFilter: { ...filters.colorFilter, displayStyle },
                          })
                        }
                      >
                        <SelectTrigger className="w-48">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="swatches">Color Swatches</SelectItem>
                          <SelectItem value="dropdown">Dropdown</SelectItem>
                          <SelectItem value="checkboxes">Checkboxes</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={filters.colorFilter.showColorName}
                        onCheckedChange={(showColorName) =>
                          onFiltersChange({
                            colorFilter: { ...filters.colorFilter, showColorName },
                          })
                        }
                      />
                      <Label>Show Color Names</Label>
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Brand Filter */}
            <AccordionItem value="brand">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                  <span>Brand Filter</span>
                  {filters.brandFilter.enabled && (
                    <Badge variant="secondary" className="text-xs">Enabled</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={filters.brandFilter.enabled}
                    onCheckedChange={(enabled) =>
                      onFiltersChange({
                        brandFilter: { ...filters.brandFilter, enabled },
                      })
                    }
                  />
                  <Label>Enable Brand Filter</Label>
                </div>
                {filters.brandFilter.enabled && (
                  <div className="pl-6 space-y-4">
                    <div className="space-y-2">
                      <Label>Display Style</Label>
                      <Select
                        value={filters.brandFilter.displayStyle}
                        onValueChange={(displayStyle: "dropdown" | "checkboxes" | "search") =>
                          onFiltersChange({
                            brandFilter: { ...filters.brandFilter, displayStyle },
                          })
                        }
                      >
                        <SelectTrigger className="w-48">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="checkboxes">Checkboxes</SelectItem>
                          <SelectItem value="dropdown">Dropdown</SelectItem>
                          <SelectItem value="search">Searchable</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={filters.brandFilter.showLogo}
                        onCheckedChange={(showLogo) =>
                          onFiltersChange({
                            brandFilter: { ...filters.brandFilter, showLogo },
                          })
                        }
                      />
                      <Label>Show Brand Logos</Label>
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      )}
    </Card>
  );
}

// ============================================================================
// Grid Section Component
// ============================================================================

interface GridSectionProps {
  grid: CategoryGridConfig;
  onGridChange: (updates: Partial<CategoryGridConfig>) => void;
  onToggleSortOption: (sortId: string) => void;
}

function GridSection({ grid, onGridChange, onToggleSortOption }: GridSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Product Grid</CardTitle>
        <CardDescription>
          Configure how products are displayed in the category
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Layout Style</Label>
            <Select
              value={grid.layout}
              onValueChange={(layout: CategoryGridConfig["layout"]) =>
                onGridChange({ layout })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="grid">Grid</SelectItem>
                <SelectItem value="list">List</SelectItem>
                <SelectItem value="masonry">Masonry</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Gap Size</Label>
            <Select
              value={grid.gap}
              onValueChange={(gap: CategoryGridConfig["gap"]) => onGridChange({ gap })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sm">Small</SelectItem>
                <SelectItem value="md">Medium</SelectItem>
                <SelectItem value="lg">Large</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Products Per Page</Label>
            <Select
              value={grid.productsPerPage.toString()}
              onValueChange={(value) =>
                onGridChange({ productsPerPage: parseInt(value) })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="8">8 products</SelectItem>
                <SelectItem value="12">12 products</SelectItem>
                <SelectItem value="16">16 products</SelectItem>
                <SelectItem value="24">24 products</SelectItem>
                <SelectItem value="36">36 products</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator />

        <div className="space-y-4">
          <h4 className="font-medium">Grid Columns</h4>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Mobile</Label>
              <Select
                value={grid.columns.mobile.toString()}
                onValueChange={(value) =>
                  onGridChange({
                    columns: { ...grid.columns, mobile: parseInt(value) },
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 column</SelectItem>
                  <SelectItem value="2">2 columns</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Tablet</Label>
              <Select
                value={grid.columns.tablet.toString()}
                onValueChange={(value) =>
                  onGridChange({
                    columns: { ...grid.columns, tablet: parseInt(value) },
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">2 columns</SelectItem>
                  <SelectItem value="3">3 columns</SelectItem>
                  <SelectItem value="4">4 columns</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Desktop</Label>
              <Select
                value={grid.columns.desktop.toString()}
                onValueChange={(value) =>
                  onGridChange({
                    columns: { ...grid.columns, desktop: parseInt(value) },
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 columns</SelectItem>
                  <SelectItem value="4">4 columns</SelectItem>
                  <SelectItem value="5">5 columns</SelectItem>
                  <SelectItem value="6">6 columns</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <Separator />

        <div className="space-y-4">
          <h4 className="font-medium">Pagination</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                checked={grid.showPagination}
                onCheckedChange={(showPagination) => onGridChange({ showPagination })}
              />
              <Label>Show Pagination</Label>
            </div>

            {grid.showPagination && (
              <div className="space-y-2">
                <Label>Pagination Style</Label>
                <Select
                  value={grid.paginationStyle}
                  onValueChange={(paginationStyle: CategoryGridConfig["paginationStyle"]) =>
                    onGridChange({ paginationStyle })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="numbers">Page Numbers</SelectItem>
                    <SelectItem value="loadMore">Load More Button</SelectItem>
                    <SelectItem value="infinite">Infinite Scroll</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>

        <Separator />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">Sort Options</h4>
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Default Sort</Label>
              <Select
                value={grid.defaultSort}
                onValueChange={(defaultSort) => onGridChange({ defaultSort })}
              >
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {grid.sortOptions
                    .filter((opt) => opt.enabled)
                    .map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>
                        {opt.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {grid.sortOptions.map((option) => (
              <Button
                key={option.id}
                variant={option.enabled ? "secondary" : "outline"}
                size="sm"
                onClick={() => onToggleSortOption(option.id)}
                className="justify-start gap-2"
              >
                {option.enabled ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <X className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="truncate">{option.label}</span>
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Product Card Section Component
// ============================================================================

interface ProductCardSectionProps {
  productCard: CategoryProductCardConfig;
  onProductCardChange: (updates: Partial<CategoryProductCardConfig>) => void;
}

function ProductCardSection({
  productCard,
  onProductCardChange,
}: ProductCardSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Product Card Design</CardTitle>
        <CardDescription>
          Configure how product cards appear in the category grid
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Card Style</Label>
            <Select
              value={productCard.style}
              onValueChange={(style: CategoryProductCardConfig["style"]) =>
                onProductCardChange({ style })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard</SelectItem>
                <SelectItem value="overlay">Overlay</SelectItem>
                <SelectItem value="minimal">Minimal</SelectItem>
                <SelectItem value="detailed">Detailed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Image Aspect Ratio</Label>
            <Select
              value={productCard.imageAspectRatio}
              onValueChange={(imageAspectRatio: CategoryProductCardConfig["imageAspectRatio"]) =>
                onProductCardChange({ imageAspectRatio })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1:1">Square (1:1)</SelectItem>
                <SelectItem value="4:3">Landscape (4:3)</SelectItem>
                <SelectItem value="3:4">Portrait (3:4)</SelectItem>
                <SelectItem value="16:9">Wide (16:9)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Hover Effect</Label>
            <Select
              value={productCard.hoverEffect}
              onValueChange={(hoverEffect: CategoryProductCardConfig["hoverEffect"]) =>
                onProductCardChange({ hoverEffect })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="zoom">Zoom</SelectItem>
                <SelectItem value="slide">Slide (Second Image)</SelectItem>
                <SelectItem value="overlay">Info Overlay</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator />

        <div className="space-y-4">
          <h4 className="font-medium">Card Features</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                checked={productCard.showQuickView}
                onCheckedChange={(showQuickView) =>
                  onProductCardChange({ showQuickView })
                }
              />
              <Label>Quick View Button</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={productCard.showWishlist}
                onCheckedChange={(showWishlist) =>
                  onProductCardChange({ showWishlist })
                }
              />
              <Label>Wishlist Button</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={productCard.showAddToCart}
                onCheckedChange={(showAddToCart) =>
                  onProductCardChange({ showAddToCart })
                }
              />
              <Label>Add to Cart Button</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={productCard.showRating}
                onCheckedChange={(showRating) =>
                  onProductCardChange({ showRating })
                }
              />
              <Label>Product Rating</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={productCard.showBrand}
                onCheckedChange={(showBrand) => onProductCardChange({ showBrand })}
              />
              <Label>Brand Name</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={productCard.showBadges}
                onCheckedChange={(showBadges) =>
                  onProductCardChange({ showBadges })
                }
              />
              <Label>Product Badges</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={productCard.showComparePrice}
                onCheckedChange={(showComparePrice) =>
                  onProductCardChange({ showComparePrice })
                }
              />
              <Label>Compare Price</Label>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Quick View Section Component
// ============================================================================

interface QuickViewSectionProps {
  quickView: QuickViewConfig;
  onQuickViewChange: (updates: Partial<QuickViewConfig>) => void;
}

function QuickViewSection({ quickView, onQuickViewChange }: QuickViewSectionProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Quick View Modal</CardTitle>
            <CardDescription>
              Configure the product quick view popup
            </CardDescription>
          </div>
          <Switch
            checked={quickView.enabled}
            onCheckedChange={(enabled) => onQuickViewChange({ enabled })}
          />
        </div>
      </CardHeader>
      {quickView.enabled && (
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                checked={quickView.showImages}
                onCheckedChange={(showImages) => onQuickViewChange({ showImages })}
              />
              <Label>Product Images</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={quickView.showVariants}
                onCheckedChange={(showVariants) =>
                  onQuickViewChange({ showVariants })
                }
              />
              <Label>Variant Selector</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={quickView.showDescription}
                onCheckedChange={(showDescription) =>
                  onQuickViewChange({ showDescription })
                }
              />
              <Label>Description</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={quickView.showAddToCart}
                onCheckedChange={(showAddToCart) =>
                  onQuickViewChange({ showAddToCart })
                }
              />
              <Label>Add to Cart</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={quickView.showWishlist}
                onCheckedChange={(showWishlist) =>
                  onQuickViewChange({ showWishlist })
                }
              />
              <Label>Wishlist Button</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={quickView.showShare}
                onCheckedChange={(showShare) => onQuickViewChange({ showShare })}
              />
              <Label>Share Button</Label>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ============================================================================
// Size Guide Section Component
// ============================================================================

interface SizeGuideSectionProps {
  sizeGuide: SizeGuideConfig;
  onSizeGuideChange: (updates: Partial<SizeGuideConfig>) => void;
}

function SizeGuideSection({ sizeGuide, onSizeGuideChange }: SizeGuideSectionProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Size Guide</CardTitle>
            <CardDescription>
              Configure size guide visibility and content
            </CardDescription>
          </div>
          <Switch
            checked={sizeGuide.enabled}
            onCheckedChange={(enabled) => onSizeGuideChange({ enabled })}
          />
        </div>
      </CardHeader>
      {sizeGuide.enabled && (
        <CardContent>
          <div className="space-y-4">
            <h4 className="font-medium">Show Size Guide On</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <Switch
                  checked={sizeGuide.showInProductCard}
                  onCheckedChange={(showInProductCard) =>
                    onSizeGuideChange({ showInProductCard })
                  }
                />
                <Label>Product Cards</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={sizeGuide.showInQuickView}
                  onCheckedChange={(showInQuickView) =>
                    onSizeGuideChange({ showInQuickView })
                  }
                />
                <Label>Quick View Modal</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={sizeGuide.showInProductPage}
                  onCheckedChange={(showInProductPage) =>
                    onSizeGuideChange({ showInProductPage })
                  }
                />
                <Label>Product Page</Label>
              </div>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ============================================================================
// Featured Section Component
// ============================================================================

interface FeaturedSectionProps {
  featured: CategoryFeaturedConfig;
  onFeaturedChange: (updates: Partial<CategoryFeaturedConfig>) => void;
}

function FeaturedSection({ featured, onFeaturedChange }: FeaturedSectionProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Featured Products</CardTitle>
            <CardDescription>
              Display featured products on category pages
            </CardDescription>
          </div>
          <Switch
            checked={featured.enabled}
            onCheckedChange={(enabled) => onFeaturedChange({ enabled })}
          />
        </div>
      </CardHeader>
      {featured.enabled && (
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="featuredTitle">Section Title</Label>
              <Input
                id="featuredTitle"
                value={featured.title}
                onChange={(e) => onFeaturedChange({ title: e.target.value })}
                placeholder="Featured Products"
              />
            </div>

            <div className="space-y-2">
              <Label>Display Style</Label>
              <Select
                value={featured.displayStyle}
                onValueChange={(displayStyle: CategoryFeaturedConfig["displayStyle"]) =>
                  onFeaturedChange({ displayStyle })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="carousel">Carousel</SelectItem>
                  <SelectItem value="grid">Grid</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Max Products</Label>
              <Select
                value={featured.maxProducts.toString()}
                onValueChange={(value) =>
                  onFeaturedChange({ maxProducts: parseInt(value) })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="4">4 products</SelectItem>
                  <SelectItem value="6">6 products</SelectItem>
                  <SelectItem value="8">8 products</SelectItem>
                  <SelectItem value="12">12 products</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Position</Label>
              <Select
                value={featured.position}
                onValueChange={(position: CategoryFeaturedConfig["position"]) =>
                  onFeaturedChange({ position })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="top">Top of Page</SelectItem>
                  <SelectItem value="bottom">Bottom of Page</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ============================================================================
// SEO Section Component
// ============================================================================

interface SEOSectionProps {
  seo: CategoryPageConfig["seo"];
  onSeoChange: (seo: CategoryPageConfig["seo"]) => void;
}

function SEOSection({ seo, onSeoChange }: SEOSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>SEO Settings</CardTitle>
        <CardDescription>
          Configure search engine optimization for category pages
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="titleTemplate">Title Template</Label>
            <Input
              id="titleTemplate"
              value={seo.titleTemplate}
              onChange={(e) =>
                onSeoChange({ ...seo, titleTemplate: e.target.value })
              }
              placeholder="{category} | {store}"
            />
            <p className="text-xs text-muted-foreground">
              Available variables: {"{category}"}, {"{store}"}, {"{count}"}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="descriptionTemplate">Description Template</Label>
            <Input
              id="descriptionTemplate"
              value={seo.descriptionTemplate}
              onChange={(e) =>
                onSeoChange({ ...seo, descriptionTemplate: e.target.value })
              }
              placeholder="Shop {category} at {store}..."
            />
            <p className="text-xs text-muted-foreground">
              Available variables: {"{category}"}, {"{store}"}, {"{count}"}
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              checked={seo.showStructuredData}
              onCheckedChange={(showStructuredData) =>
                onSeoChange({ ...seo, showStructuredData })
              }
            />
            <Label>Enable Structured Data (JSON-LD)</Label>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
