"use client";

/**
 * Hero Editor Component
 * 
 * Editor for customizing the storefront hero section.
 * Supports multiple layouts, video backgrounds, parallax, and typing effects.
 */

import type { HeroSection, HeroLayout, HeroStyle } from "@/lib/storefront/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Lightbulb } from "lucide-react";

interface HeroEditorProps {
  hero: HeroSection;
  storeSlug: string;
  onHeroChange: (hero: HeroSection) => void;
}

export function HeroEditor({ hero, storeSlug: _storeSlug, onHeroChange }: HeroEditorProps) {
  const updateHero = (updates: Partial<HeroSection>) => {
    onHeroChange({ ...hero, ...updates });
  };

  const addTypingText = () => {
    const currentTexts = hero.typingTexts || [hero.title];
    updateHero({ typingTexts: [...currentTexts, ""] });
  };

  const updateTypingText = (index: number, value: string) => {
    const texts = [...(hero.typingTexts || [hero.title])];
    texts[index] = value;
    updateHero({ typingTexts: texts });
  };

  const removeTypingText = (index: number) => {
    const texts = (hero.typingTexts || []).filter((_, i) => i !== index);
    updateHero({ typingTexts: texts.length > 0 ? texts : undefined });
  };

  return (
    <div className="space-y-6">
      {/* Enable Toggle - Enhanced */}
      <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
        <div className="space-y-0.5">
          <Label className="text-base">Enable Hero Section</Label>
          <p className="text-sm text-muted-foreground">
            Show or hide the hero banner on your storefront homepage
          </p>
        </div>
        <Switch
          checked={hero.enabled}
          onCheckedChange={(enabled) => updateHero({ enabled })}
        />
      </div>
      
      {!hero.enabled && (
        <Alert>
          <Lightbulb className="h-4 w-4" />
          <AlertDescription>
            Enable the hero section to showcase your brand with eye-catching visuals and compelling calls-to-action.
          </AlertDescription>
        </Alert>
      )}

      {hero.enabled && (
        <>
          <Separator />

          {/* Style & Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="heroStyle">Style</Label>
              <Select
                value={hero.style}
                onValueChange={(value) =>
                  updateHero({ style: value as HeroStyle })
                }
              >
                <SelectTrigger id="heroStyle">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gradient">Gradient Background</SelectItem>
                  <SelectItem value="image">Background Image</SelectItem>
                  <SelectItem value="video">Video Background</SelectItem>
                  <SelectItem value="split">Split Layout</SelectItem>
                  <SelectItem value="minimal">Minimal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {hero.style === "split" && (
              <div className="space-y-2">
                <Label htmlFor="heroLayout">Layout</Label>
                <Select
                  value={hero.layout || "split-left"}
                  onValueChange={(value) =>
                    updateHero({ layout: value as HeroLayout })
                  }
                >
                  <SelectTrigger id="heroLayout">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="split-left">Image Left</SelectItem>
                    <SelectItem value="split-right">Image Right</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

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

            {hero.style !== "split" && (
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
            )}

            {(hero.style === "image" || hero.style === "video") && (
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

            {/* Background Media */}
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

            {hero.style === "video" && (
              <div className="space-y-2">
                <Label htmlFor="videoUrl">Video URL (YouTube/Vimeo)</Label>
                <Input
                  id="videoUrl"
                  type="url"
                  value={hero.videoUrl || ""}
                  onChange={(e) => updateHero({ videoUrl: e.target.value })}
                  placeholder="https://youtube.com/watch?v=... or https://vimeo.com/..."
                />
                <p className="text-xs text-muted-foreground">
                  Paste a YouTube or Vimeo URL. Video will autoplay muted in the background.
                </p>
              </div>
            )}

            {hero.style === "split" && (
              <div className="space-y-2">
                <Label htmlFor="splitImage">Split Image URL</Label>
                <Input
                  id="splitImage"
                  type="url"
                  value={hero.splitImage || hero.backgroundImage || ""}
                  onChange={(e) => updateHero({ splitImage: e.target.value })}
                  placeholder="https://example.com/hero-image.jpg"
                />
                <p className="text-xs text-muted-foreground">
                  Image displayed alongside your hero content
                </p>
              </div>
            )}
          </div>

          <Separator />

          {/* Advanced Effects */}
          <div className="space-y-4">
            <h4 className="font-medium">Effects</h4>
            
            {(hero.style === "image" || hero.style === "video") && (
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Parallax Scrolling</Label>
                  <p className="text-sm text-muted-foreground">
                    Background moves slower than content when scrolling
                  </p>
                </div>
                <Switch
                  checked={hero.enableParallax ?? false}
                  onCheckedChange={(enableParallax) => updateHero({ enableParallax })}
                />
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Typing Animation</Label>
                <p className="text-sm text-muted-foreground">
                  Animate title with typing effect
                </p>
              </div>
              <Switch
                checked={hero.enableTypingEffect ?? false}
                onCheckedChange={(enableTypingEffect) => updateHero({ enableTypingEffect })}
              />
            </div>

            {hero.enableTypingEffect && (
              <div className="space-y-3 pl-4 border-l-2 border-muted">
                <Label>Rotating Texts</Label>
                <p className="text-xs text-muted-foreground">
                  Add multiple texts to cycle through with the typing animation
                </p>
                {(hero.typingTexts || [hero.title]).map((text, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      value={text}
                      onChange={(e) => updateTypingText(index, e.target.value)}
                      placeholder={`Text ${index + 1}`}
                    />
                    {(hero.typingTexts?.length || 1) > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeTypingText(index)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addTypingText}
                  disabled={(hero.typingTexts?.length || 1) >= 5}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Text
                </Button>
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
