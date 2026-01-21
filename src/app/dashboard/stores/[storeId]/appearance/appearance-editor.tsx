"use client";

/**
 * Appearance Editor Component
 * 
 * Client-side editor for storefront customization.
 * Provides tabbed interface for different sections.
 */

import { useState, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  Loader2, 
  RotateCcw, 
  Palette, 
  Sparkles, 
  LayoutGrid, 
  Megaphone, 
  Shield, 
  TrendingUp, 
  Mail, 
  Image as ImageIcon,
  FolderOpen
} from "lucide-react";
import { cn } from "@/lib/utils";
import { parseStorefrontConfig, getDefaultNewsletterSection, getDefaultTestimonialsSection, getDefaultBrandsSection, getDefaultCategoryPageConfig } from "@/lib/storefront/defaults";
import type { StorefrontConfig } from "@/lib/storefront/types";
import { ThemeSelector } from "@/components/dashboard/storefront/theme-selector";
import { HeroEditor } from "@/components/dashboard/storefront/hero-editor";
import { TrustBadgesEditor } from "@/components/dashboard/storefront/trust-badges-editor";
import { DiscountBannersEditor } from "@/components/dashboard/storefront/discount-banners-editor";
import { SectionsEditor } from "@/components/dashboard/storefront/sections-editor";
import { NewsletterEditor } from "@/components/dashboard/storefront/newsletter-editor";
import { TestimonialsEditor } from "@/components/dashboard/storefront/testimonials-editor";
import { SocialProofEditor } from "@/components/dashboard/storefront/social-proof-editor";
import { FooterEditor } from "@/components/dashboard/storefront/footer-editor";
import { CategoryPageEditor } from "@/components/dashboard/storefront/category-page-editor";

interface AppearanceEditorProps {
  storeId: string;
  storeName: string;
  storeSlug: string;
  initialConfig: string | null;
}

export function AppearanceEditor({
  storeId,
  storeName,
  storeSlug,
  initialConfig,
}: AppearanceEditorProps) {
  const [config, setConfig] = useState<StorefrontConfig>(() =>
    parseStorefrontConfig(initialConfig, storeName)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const updateConfig = useCallback((updates: Partial<StorefrontConfig>) => {
    setConfig((prev) => ({
      ...prev,
      ...updates,
    }));
    setHasChanges(true);
  }, []);

  const saveChanges = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`/api/stores/${storeId}/storefront`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to save changes");
      }

      toast.success("Changes saved successfully");
      setHasChanges(false);
    } catch (error) {
      console.error("Save error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to save changes");
    } finally {
      setIsSaving(false);
    }
  };

  const resetToDefaults = async () => {
    setIsResetting(true);
    try {
      const response = await fetch(`/api/stores/${storeId}/storefront`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to reset configuration");
      }

      const data = await response.json();
      setConfig(data.storefront);
      setHasChanges(false);
      toast.success("Configuration reset to defaults");
    } catch (error) {
      console.error("Reset error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to reset configuration");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Save Bar - Enhanced with better visual feedback */}
      <div className={cn(
        "flex items-center justify-between p-4 rounded-lg border transition-all",
        hasChanges 
          ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900" 
          : "bg-muted/50 border-muted"
      )}>
        <div className="flex items-center gap-3">
          {hasChanges && (
            <>
              <Badge variant="secondary" className="gap-1">
                <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                Unsaved changes
              </Badge>
              <span className="text-sm text-muted-foreground hidden sm:inline">
                Don&apos;t forget to save your customizations
              </span>
            </>
          )}
          {!hasChanges && (
            <span className="text-sm text-muted-foreground">
              All changes saved
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={resetToDefaults}
            disabled={isResetting || isSaving}
          >
            {isResetting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RotateCcw className="h-4 w-4 mr-2" />
            )}
            Reset to Defaults
          </Button>
          <Button
            size="sm"
            onClick={saveChanges}
            disabled={isSaving || !hasChanges}
            className="min-w-[120px]"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Save Changes
          </Button>
        </div>
      </div>

      {/* Editor Tabs - Enhanced with icons and better layout */}
      <Tabs defaultValue="theme" className="w-full">
        <TabsList className="inline-flex h-auto flex-wrap items-center justify-start gap-1 bg-muted p-1 rounded-lg w-full">
          <TabsTrigger value="theme" className="gap-2">
            <Palette className="h-4 w-4" />
            <span>Theme</span>
          </TabsTrigger>
          <TabsTrigger value="hero" className="gap-2">
            <Sparkles className="h-4 w-4" />
            <span>Hero</span>
          </TabsTrigger>
          <TabsTrigger value="sections" className="gap-2">
            <LayoutGrid className="h-4 w-4" />
            <span>Sections</span>
          </TabsTrigger>
          <TabsTrigger value="categories" className="gap-2">
            <FolderOpen className="h-4 w-4" />
            <span>Category Pages</span>
          </TabsTrigger>
          <TabsTrigger value="banners" className="gap-2">
            <Megaphone className="h-4 w-4" />
            <span>Banners</span>
          </TabsTrigger>
          <TabsTrigger value="badges" className="gap-2">
            <Shield className="h-4 w-4" />
            <span>Trust</span>
          </TabsTrigger>
          <TabsTrigger value="social" className="gap-2">
            <TrendingUp className="h-4 w-4" />
            <span>Social</span>
          </TabsTrigger>
          <TabsTrigger value="newsletter" className="gap-2">
            <Mail className="h-4 w-4" />
            <span>Newsletter</span>
          </TabsTrigger>
          <TabsTrigger value="footer" className="gap-2">
            <ImageIcon className="h-4 w-4" />
            <span>Footer</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="theme" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Theme Settings</CardTitle>
              <CardDescription>
                Choose a theme template or customize colors and typography
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ThemeSelector
                theme={config.theme}
                onThemeChange={(theme) => updateConfig({ theme })}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="hero" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Hero Section</CardTitle>
              <CardDescription>
                Customize the hero section that appears at the top of your storefront
              </CardDescription>
            </CardHeader>
            <CardContent>
              <HeroEditor
                hero={config.hero}
                storeSlug={storeSlug}
                onHeroChange={(hero) => updateConfig({ hero })}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sections" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Content Sections</CardTitle>
              <CardDescription>
                Configure categories and featured products sections
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SectionsEditor
                featuredProducts={config.featuredProducts}
                categories={config.categories}
                onFeaturedProductsChange={(featuredProducts) =>
                  updateConfig({ featuredProducts })
                }
                onCategoriesChange={(categories) => updateConfig({ categories })}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Category Page Builder</CardTitle>
              <CardDescription>
                Customize how your category pages look and function. Configure filters, 
                product grids, quick view modals, and more for a fully customizable shopping experience.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CategoryPageEditor
                config={config.categoryPages || getDefaultCategoryPageConfig()}
                onConfigChange={(categoryPages) => updateConfig({ categoryPages })}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="banners" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Discount Banners</CardTitle>
              <CardDescription>
                Create promotional banners to highlight sales and discounts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DiscountBannersEditor
                banners={config.discountBanners}
                onBannersChange={(discountBanners) =>
                  updateConfig({ discountBanners })
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="badges" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Trust Badges</CardTitle>
              <CardDescription>
                Configure trust indicators to build customer confidence
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TrustBadgesEditor
                trustBadges={config.trustBadges}
                onTrustBadgesChange={(trustBadges) =>
                  updateConfig({ trustBadges })
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="social" className="mt-6">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Testimonials</CardTitle>
                <CardDescription>
                  Showcase customer reviews and testimonials
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TestimonialsEditor
                  testimonials={config.testimonials || getDefaultTestimonialsSection()}
                  onTestimonialsChange={(testimonials) =>
                    updateConfig({ testimonials })
                  }
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Brands & Partners</CardTitle>
                <CardDescription>
                  Display partner or brand logos to build trust
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SocialProofEditor
                  brands={config.brands || getDefaultBrandsSection()}
                  onBrandsChange={(brands) => updateConfig({ brands })}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="newsletter" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Newsletter Signup</CardTitle>
              <CardDescription>
                Configure the email newsletter signup section
              </CardDescription>
            </CardHeader>
            <CardContent>
              <NewsletterEditor
                newsletter={config.newsletter || getDefaultNewsletterSection()}
                onNewsletterChange={(newsletter) =>
                  updateConfig({ newsletter })
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="footer" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Footer Settings</CardTitle>
              <CardDescription>
                Customize your store footer with social links and custom navigation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FooterEditor
                footer={config.footer}
                onFooterChange={(footer) => updateConfig({ footer })}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
