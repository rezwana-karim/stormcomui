"use client";

/**
 * Discount Banners Editor Component
 * 
 * Editor for managing promotional discount banners.
 */

import { createId } from "@paralleldrive/cuid2";
import type { DiscountBanner } from "@/lib/storefront/types";
import { isValidHexColor } from "@/lib/storefront/defaults";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";

interface DiscountBannersEditorProps {
  banners: DiscountBanner[];
  onBannersChange: (banners: DiscountBanner[]) => void;
}

export function DiscountBannersEditor({
  banners,
  onBannersChange,
}: DiscountBannersEditorProps) {
  const updateBanner = (id: string, updates: Partial<DiscountBanner>) => {
    onBannersChange(
      banners.map((banner) =>
        banner.id === id ? { ...banner, ...updates } : banner
      )
    );
  };

  const addBanner = () => {
    if (banners.length >= 5) return;
    
    const newBanner: DiscountBanner = {
      id: createId(),
      enabled: false,
      text: "Use code SAVE10 for 10% off!",
      backgroundColor: "#4F46E5",
      textColor: "#FFFFFF",
      position: "top",
      dismissible: true,
    };
    
    onBannersChange([...banners, newBanner]);
  };

  const removeBanner = (id: string) => {
    onBannersChange(banners.filter((banner) => banner.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Info */}
      <p className="text-sm text-muted-foreground">
        Create promotional banners to highlight sales, discount codes, and special offers.
        Banners appear at the top or bottom of your storefront.
      </p>

      {/* Banners List */}
      {banners.length > 0 && (
        <div className="space-y-4">
          {banners.map((banner, index) => (
            <div
              key={banner.id}
              className="p-4 border rounded-lg space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Banner {index + 1}</h4>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={banner.enabled}
                    onCheckedChange={(enabled) =>
                      updateBanner(banner.id, { enabled })
                    }
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeBanner(banner.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>

              {/* Preview */}
              <div
                className="p-3 rounded text-center text-sm font-medium"
                style={{
                  backgroundColor: banner.backgroundColor,
                  color: banner.textColor,
                }}
              >
                {banner.text || "Banner preview"}
              </div>

              {/* Banner Content */}
              <div className="space-y-2">
                <Label htmlFor={`banner-text-${banner.id}`}>Banner Text</Label>
                <Input
                  id={`banner-text-${banner.id}`}
                  value={banner.text}
                  onChange={(e) =>
                    updateBanner(banner.id, { text: e.target.value })
                  }
                  placeholder="Use code SAVE10 for 10% off!"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor={`banner-link-${banner.id}`}>Link (optional)</Label>
                  <Input
                    id={`banner-link-${banner.id}`}
                    value={banner.link || ""}
                    onChange={(e) =>
                      updateBanner(banner.id, { link: e.target.value || undefined })
                    }
                    placeholder="/products?discount=true"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`banner-position-${banner.id}`}>Position</Label>
                  <Select
                    value={banner.position}
                    onValueChange={(value) =>
                      updateBanner(banner.id, {
                        position: value as DiscountBanner["position"],
                      })
                    }
                  >
                    <SelectTrigger id={`banner-position-${banner.id}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="top">Top of Page</SelectItem>
                      <SelectItem value="bottom">Bottom of Page</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor={`banner-bg-${banner.id}`}>Background</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      id={`banner-bg-${banner.id}`}
                      value={banner.backgroundColor}
                      onChange={(e) =>
                        updateBanner(banner.id, { backgroundColor: e.target.value })
                      }
                      className="w-12 h-10 p-1 cursor-pointer"
                    />
                    <Input
                      type="text"
                      value={banner.backgroundColor}
                      onChange={(e) => {
                        if (isValidHexColor(e.target.value)) {
                          updateBanner(banner.id, { backgroundColor: e.target.value });
                        }
                      }}
                      className="flex-1 font-mono text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`banner-text-color-${banner.id}`}>Text Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      id={`banner-text-color-${banner.id}`}
                      value={banner.textColor}
                      onChange={(e) =>
                        updateBanner(banner.id, { textColor: e.target.value })
                      }
                      className="w-12 h-10 p-1 cursor-pointer"
                    />
                    <Input
                      type="text"
                      value={banner.textColor}
                      onChange={(e) => {
                        if (isValidHexColor(e.target.value)) {
                          updateBanner(banner.id, { textColor: e.target.value });
                        }
                      }}
                      className="flex-1 font-mono text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`banner-expires-${banner.id}`}>Expires At</Label>
                  <Input
                    type="datetime-local"
                    id={`banner-expires-${banner.id}`}
                    value={banner.expiresAt ? new Date(banner.expiresAt).toISOString().slice(0, 16) : ""}
                    onChange={(e) =>
                      updateBanner(banner.id, {
                        expiresAt: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                      })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label>Dismissible</Label>
                  <div className="flex items-center h-10">
                    <Switch
                      checked={banner.dismissible}
                      onCheckedChange={(dismissible) =>
                        updateBanner(banner.id, { dismissible })
                      }
                    />
                    <span className="ml-2 text-sm text-muted-foreground">
                      {banner.dismissible ? "Yes" : "No"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {banners.length === 0 && (
        <div className="text-center py-8 border-2 border-dashed rounded-lg">
          <p className="text-muted-foreground mb-4">No discount banners yet</p>
          <Button variant="outline" onClick={addBanner}>
            <Plus className="h-4 w-4 mr-2" />
            Add Your First Banner
          </Button>
        </div>
      )}

      {/* Add Banner Button */}
      {banners.length > 0 && banners.length < 5 && (
        <Button variant="outline" onClick={addBanner} className="w-full">
          <Plus className="h-4 w-4 mr-2" />
          Add Discount Banner
        </Button>
      )}

      {banners.length >= 5 && (
        <p className="text-sm text-muted-foreground text-center">
          Maximum of 5 discount banners allowed
        </p>
      )}
    </div>
  );
}
