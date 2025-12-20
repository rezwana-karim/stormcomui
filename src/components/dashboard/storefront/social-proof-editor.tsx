"use client";

/**
 * Social Proof Editor Component
 * 
 * Editor for managing brands/partners carousel section.
 */

import { useState } from "react";
import type { BrandsSection, BrandLogo } from "@/lib/storefront/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2, GripVertical, Pencil, Building2 } from "lucide-react";
import { createId } from "@paralleldrive/cuid2";

interface SocialProofEditorProps {
  brands: BrandsSection;
  onBrandsChange: (brands: BrandsSection) => void;
}

function createBrand(overrides?: Partial<BrandLogo>): BrandLogo {
  return {
    id: createId(),
    name: '',
    logoUrl: '',
    ...overrides,
  };
}

function BrandForm({ 
  brand, 
  onSave, 
  onCancel 
}: { 
  brand: BrandLogo; 
  onSave: (brand: BrandLogo) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState(brand);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="brandName">Brand Name *</Label>
        <Input
          id="brandName"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Acme Inc."
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="brandLogo">Logo URL *</Label>
        <Input
          id="brandLogo"
          type="url"
          value={formData.logoUrl}
          onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
          placeholder="https://example.com/logo.png"
          required
        />
        <p className="text-xs text-muted-foreground">
          Use a transparent PNG or SVG for best results
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="brandWebsite">Website URL (optional)</Label>
        <Input
          id="brandWebsite"
          type="url"
          value={formData.websiteUrl || ""}
          onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
          placeholder="https://example.com"
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save Brand</Button>
      </DialogFooter>
    </form>
  );
}

export function SocialProofEditor({ brands, onBrandsChange }: SocialProofEditorProps) {
  const [editingBrand, setEditingBrand] = useState<BrandLogo | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const updateBrands = (updates: Partial<BrandsSection>) => {
    onBrandsChange({ ...brands, ...updates });
  };

  const addBrand = () => {
    const newBrand = createBrand();
    setEditingBrand(newBrand);
    setIsDialogOpen(true);
  };

  const editBrand = (brand: BrandLogo) => {
    setEditingBrand(brand);
    setIsDialogOpen(true);
  };

  const saveBrand = (brand: BrandLogo) => {
    const existingIndex = brands.brands.findIndex(b => b.id === brand.id);
    
    if (existingIndex >= 0) {
      // Update existing
      const updated = [...brands.brands];
      updated[existingIndex] = brand;
      updateBrands({ brands: updated });
    } else {
      // Add new
      updateBrands({ brands: [...brands.brands, brand] });
    }
    
    setIsDialogOpen(false);
    setEditingBrand(null);
  };

  const removeBrand = (id: string) => {
    updateBrands({
      brands: brands.brands.filter(b => b.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Enable Toggle */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Enable Brands/Partners Section</Label>
          <p className="text-sm text-muted-foreground">
            Display partner or brand logos on your storefront
          </p>
        </div>
        <Switch
          checked={brands.enabled}
          onCheckedChange={(enabled) => updateBrands({ enabled })}
        />
      </div>

      {brands.enabled && (
        <>
          <Separator />

          {/* Section Settings */}
          <div className="space-y-4">
            <h4 className="font-medium">Section Settings</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="brandsTitle">Section Title (optional)</Label>
                <Input
                  id="brandsTitle"
                  value={brands.title || ""}
                  onChange={(e) => updateBrands({ title: e.target.value })}
                  placeholder="Trusted By"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="brandsSubtitle">Subtitle (optional)</Label>
                <Input
                  id="brandsSubtitle"
                  value={brands.subtitle || ""}
                  onChange={(e) => updateBrands({ subtitle: e.target.value })}
                  placeholder="Leading brands trust us"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Grayscale Logos</Label>
                <p className="text-sm text-muted-foreground">
                  Display logos in grayscale with color on hover
                </p>
              </div>
              <Switch
                checked={brands.grayscale ?? true}
                onCheckedChange={(grayscale) => updateBrands({ grayscale })}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Auto-scroll</Label>
                <p className="text-sm text-muted-foreground">
                  Automatically scroll through logos (when 5+ brands)
                </p>
              </div>
              <Switch
                checked={brands.autoplay ?? true}
                onCheckedChange={(autoplay) => updateBrands({ autoplay })}
              />
            </div>
          </div>

          <Separator />

          {/* Brands List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Brands ({brands.brands.length})</h4>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    size="sm" 
                    onClick={addBrand}
                    disabled={brands.brands.length >= 20}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Brand
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>
                      {editingBrand?.name ? "Edit Brand" : "Add Brand"}
                    </DialogTitle>
                    <DialogDescription>
                      Add a brand or partner logo to display on your storefront
                    </DialogDescription>
                  </DialogHeader>
                  {editingBrand && (
                    <BrandForm
                      brand={editingBrand}
                      onSave={saveBrand}
                      onCancel={() => {
                        setIsDialogOpen(false);
                        setEditingBrand(null);
                      }}
                    />
                  )}
                </DialogContent>
              </Dialog>
            </div>

            {brands.brands.length === 0 ? (
              <div className="text-center py-8 bg-muted/50 rounded-lg border-2 border-dashed">
                <Building2 className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-muted-foreground mb-4">No brands added yet</p>
                <Button variant="outline" size="sm" onClick={addBrand}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Brand
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {brands.brands.map((brand) => (
                  <Card key={brand.id}>
                    <CardContent className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="text-muted-foreground cursor-move">
                          <GripVertical className="h-4 w-4" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{brand.name}</p>
                          {brand.websiteUrl && (
                            <p className="text-xs text-muted-foreground truncate">
                              {brand.websiteUrl}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => editBrand(brand)}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => removeBrand(brand.id)}
                          >
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
