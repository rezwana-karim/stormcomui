"use client";

/**
 * Hero Editor Component
 * 
 * Editor for customizing the storefront hero section.
 */

import type { HeroSection } from "@/lib/storefront/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

interface HeroEditorProps {
  hero: HeroSection;
  storeSlug: string;
  onHeroChange: (hero: HeroSection) => void;
}

export function HeroEditor({ hero, storeSlug: _storeSlug, onHeroChange }: HeroEditorProps) {
  const updateHero = (updates: Partial<HeroSection>) => {
    onHeroChange({ ...hero, ...updates });
  };

  return (
    <div className="space-y-6">
      {/* Enable Toggle */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Enable Hero Section</Label>
          <p className="text-sm text-muted-foreground">
            Show or hide the hero section on your storefront
          </p>
        </div>
        <Switch
          checked={hero.enabled}
          onCheckedChange={(enabled) => updateHero({ enabled })}
        />
      </div>

      {hero.enabled && (
        <>
          <Separator />

          {/* Style */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="heroStyle">Style</Label>
              <Select
                value={hero.style}
                onValueChange={(value) =>
                  updateHero({ style: value as HeroSection["style"] })
                }
              >
                <SelectTrigger id="heroStyle">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gradient">Gradient Background</SelectItem>
                  <SelectItem value="image">Background Image</SelectItem>
                  <SelectItem value="minimal">Minimal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="heroHeight">Height</Label>
              <Select
                value={hero.minHeight}
                onValueChange={(value) =>
                  updateHero({ minHeight: value as HeroSection["minHeight"] })
                }
              >
                <SelectTrigger id="heroHeight">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sm">Small (300px)</SelectItem>
                  <SelectItem value="md">Medium (400px)</SelectItem>
                  <SelectItem value="lg">Large (500px)</SelectItem>
                  <SelectItem value="xl">Extra Large (600px)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="heroAlignment">Alignment</Label>
              <Select
                value={hero.alignment}
                onValueChange={(value) =>
                  updateHero({ alignment: value as HeroSection["alignment"] })
                }
              >
                <SelectTrigger id="heroAlignment">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="left">Left</SelectItem>
                  <SelectItem value="center">Center</SelectItem>
                  <SelectItem value="right">Right</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {hero.style === "image" && (
              <div className="space-y-2">
                <Label htmlFor="overlayOpacity">Overlay Opacity</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="range"
                    id="overlayOpacity"
                    min="0"
                    max="100"
                    value={hero.overlayOpacity}
                    onChange={(e) =>
                      updateHero({ overlayOpacity: parseInt(e.target.value) })
                    }
                    className="flex-1"
                  />
                  <span className="text-sm text-muted-foreground w-12">
                    {hero.overlayOpacity}%
                  </span>
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Content */}
          <div className="space-y-4">
            <h4 className="font-medium">Content</h4>
            
            <div className="space-y-2">
              <Label htmlFor="heroTitle">Title</Label>
              <Input
                id="heroTitle"
                value={hero.title}
                onChange={(e) => updateHero({ title: e.target.value })}
                placeholder="Welcome to our store"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="heroSubtitle">Subtitle</Label>
              <Textarea
                id="heroSubtitle"
                value={hero.subtitle || ""}
                onChange={(e) => updateHero({ subtitle: e.target.value })}
                placeholder="Discover amazing products curated just for you"
                rows={2}
              />
            </div>

            {hero.style === "image" && (
              <div className="space-y-2">
                <Label htmlFor="backgroundImage">Background Image URL</Label>
                <Input
                  id="backgroundImage"
                  type="url"
                  value={hero.backgroundImage || ""}
                  onChange={(e) => updateHero({ backgroundImage: e.target.value })}
                  placeholder="https://example.com/image.jpg"
                />
              </div>
            )}
          </div>

          <Separator />

          {/* Primary CTA */}
          <div className="space-y-4">
            <h4 className="font-medium">Primary Button</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="primaryCTAText">Button Text</Label>
                <Input
                  id="primaryCTAText"
                  value={hero.primaryCTA?.text || ""}
                  onChange={(e) =>
                    updateHero({
                      primaryCTA: {
                        text: e.target.value,
                        link: hero.primaryCTA?.link || "/products",
                        variant: hero.primaryCTA?.variant || "primary",
                      },
                    })
                  }
                  placeholder="Shop Now"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="primaryCTALink">Button Link</Label>
                <Input
                  id="primaryCTALink"
                  value={hero.primaryCTA?.link || ""}
                  onChange={(e) =>
                    updateHero({
                      primaryCTA: {
                        text: hero.primaryCTA?.text || "Shop Now",
                        link: e.target.value,
                        variant: hero.primaryCTA?.variant || "primary",
                      },
                    })
                  }
                  placeholder="/products"
                />
                <p className="text-xs text-muted-foreground">
                  Use relative paths like /products or /categories
                </p>
              </div>
            </div>
          </div>

          {/* Secondary CTA */}
          <div className="space-y-4">
            <h4 className="font-medium">Secondary Button</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="secondaryCTAText">Button Text</Label>
                <Input
                  id="secondaryCTAText"
                  value={hero.secondaryCTA?.text || ""}
                  onChange={(e) =>
                    updateHero({
                      secondaryCTA: e.target.value
                        ? {
                            text: e.target.value,
                            link: hero.secondaryCTA?.link || "/categories",
                            variant: "outline",
                          }
                        : undefined,
                    })
                  }
                  placeholder="Browse Categories (optional)"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="secondaryCTALink">Button Link</Label>
                <Input
                  id="secondaryCTALink"
                  value={hero.secondaryCTA?.link || ""}
                  onChange={(e) =>
                    updateHero({
                      secondaryCTA: hero.secondaryCTA?.text
                        ? {
                            text: hero.secondaryCTA.text,
                            link: e.target.value,
                            variant: "outline",
                          }
                        : undefined,
                    })
                  }
                  placeholder="/categories"
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
