"use client";

/**
 * Sections Editor Component
 * 
 * Editor for configuring categories and featured products sections.
 */

import type { FeaturedProductsSection, CategoriesSection } from "@/lib/storefront/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

interface SectionsEditorProps {
  featuredProducts: FeaturedProductsSection;
  categories: CategoriesSection;
  onFeaturedProductsChange: (section: FeaturedProductsSection) => void;
  onCategoriesChange: (section: CategoriesSection) => void;
}

export function SectionsEditor({
  featuredProducts,
  categories,
  onFeaturedProductsChange,
  onCategoriesChange,
}: SectionsEditorProps) {
  return (
    <div className="space-y-8">
      {/* Categories Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Categories Section</h3>
            <p className="text-sm text-muted-foreground">
              Display product categories on your homepage
            </p>
          </div>
          <Switch
            checked={categories.enabled}
            onCheckedChange={(enabled) =>
              onCategoriesChange({ ...categories, enabled })
            }
          />
        </div>

        {categories.enabled && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-4 border-l-2">
            <div className="space-y-2">
              <Label htmlFor="categoriesTitle">Section Title</Label>
              <Input
                id="categoriesTitle"
                value={categories.title}
                onChange={(e) =>
                  onCategoriesChange({ ...categories, title: e.target.value })
                }
                placeholder="Shop by Category"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="categoriesSubtitle">Subtitle</Label>
              <Input
                id="categoriesSubtitle"
                value={categories.subtitle || ""}
                onChange={(e) =>
                  onCategoriesChange({ ...categories, subtitle: e.target.value })
                }
                placeholder="Explore our curated collections"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxCategories">Max Categories to Show</Label>
              <Select
                value={categories.maxCategories.toString()}
                onValueChange={(value) =>
                  onCategoriesChange({
                    ...categories,
                    maxCategories: parseInt(value),
                  })
                }
              >
                <SelectTrigger id="maxCategories">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="4">4 categories</SelectItem>
                  <SelectItem value="6">6 categories</SelectItem>
                  <SelectItem value="8">8 categories</SelectItem>
                  <SelectItem value="10">10 categories</SelectItem>
                  <SelectItem value="12">12 categories</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="categoriesDisplay">Display Style</Label>
              <Select
                value={categories.displayStyle}
                onValueChange={(value) =>
                  onCategoriesChange({
                    ...categories,
                    displayStyle: value as CategoriesSection["displayStyle"],
                  })
                }
              >
                <SelectTrigger id="categoriesDisplay">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="grid">Grid</SelectItem>
                  <SelectItem value="carousel">Carousel</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="showCategoriesViewAll"
                checked={categories.showViewAll}
                onCheckedChange={(showViewAll) =>
                  onCategoriesChange({ ...categories, showViewAll })
                }
              />
              <Label htmlFor="showCategoriesViewAll">
                Show &quot;View All&quot; button
              </Label>
            </div>
          </div>
        )}
      </div>

      <Separator />

      {/* Featured Products Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Featured Products Section</h3>
            <p className="text-sm text-muted-foreground">
              Showcase featured products on your homepage
            </p>
          </div>
          <Switch
            checked={featuredProducts.enabled}
            onCheckedChange={(enabled) =>
              onFeaturedProductsChange({ ...featuredProducts, enabled })
            }
          />
        </div>

        {featuredProducts.enabled && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-4 border-l-2">
            <div className="space-y-2">
              <Label htmlFor="featuredTitle">Section Title</Label>
              <Input
                id="featuredTitle"
                value={featuredProducts.title}
                onChange={(e) =>
                  onFeaturedProductsChange({
                    ...featuredProducts,
                    title: e.target.value,
                  })
                }
                placeholder="Featured Products"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="featuredSubtitle">Subtitle</Label>
              <Input
                id="featuredSubtitle"
                value={featuredProducts.subtitle || ""}
                onChange={(e) =>
                  onFeaturedProductsChange({
                    ...featuredProducts,
                    subtitle: e.target.value,
                  })
                }
                placeholder="Hand-picked favorites just for you"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="productsCount">Number of Products</Label>
              <Select
                value={featuredProducts.productsCount.toString()}
                onValueChange={(value) =>
                  onFeaturedProductsChange({
                    ...featuredProducts,
                    productsCount: parseInt(value),
                  })
                }
              >
                <SelectTrigger id="productsCount">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="4">4 products</SelectItem>
                  <SelectItem value="8">8 products</SelectItem>
                  <SelectItem value="12">12 products</SelectItem>
                  <SelectItem value="16">16 products</SelectItem>
                  <SelectItem value="24">24 products</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cardStyle">Product Card Style</Label>
              <Select
                value={featuredProducts.cardStyle}
                onValueChange={(value) =>
                  onFeaturedProductsChange({
                    ...featuredProducts,
                    cardStyle: value as FeaturedProductsSection["cardStyle"],
                  })
                }
              >
                <SelectTrigger id="cardStyle">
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

            {/* Grid Columns */}
            <div className="md:col-span-2">
              <Label className="mb-2 block">Grid Columns</Label>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="mobileColumns" className="text-xs text-muted-foreground">
                    Mobile
                  </Label>
                  <Select
                    value={featuredProducts.columns.mobile.toString()}
                    onValueChange={(value) =>
                      onFeaturedProductsChange({
                        ...featuredProducts,
                        columns: {
                          ...featuredProducts.columns,
                          mobile: parseInt(value),
                        },
                      })
                    }
                  >
                    <SelectTrigger id="mobileColumns">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 column</SelectItem>
                      <SelectItem value="2">2 columns</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tabletColumns" className="text-xs text-muted-foreground">
                    Tablet
                  </Label>
                  <Select
                    value={featuredProducts.columns.tablet.toString()}
                    onValueChange={(value) =>
                      onFeaturedProductsChange({
                        ...featuredProducts,
                        columns: {
                          ...featuredProducts.columns,
                          tablet: parseInt(value),
                        },
                      })
                    }
                  >
                    <SelectTrigger id="tabletColumns">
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
                  <Label htmlFor="desktopColumns" className="text-xs text-muted-foreground">
                    Desktop
                  </Label>
                  <Select
                    value={featuredProducts.columns.desktop.toString()}
                    onValueChange={(value) =>
                      onFeaturedProductsChange({
                        ...featuredProducts,
                        columns: {
                          ...featuredProducts.columns,
                          desktop: parseInt(value),
                        },
                      })
                    }
                  >
                    <SelectTrigger id="desktopColumns">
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

            <div className="flex items-center space-x-2">
              <Switch
                id="showFeaturedViewAll"
                checked={featuredProducts.showViewAll}
                onCheckedChange={(showViewAll) =>
                  onFeaturedProductsChange({ ...featuredProducts, showViewAll })
                }
              />
              <Label htmlFor="showFeaturedViewAll">
                Show &quot;View All&quot; button
              </Label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
