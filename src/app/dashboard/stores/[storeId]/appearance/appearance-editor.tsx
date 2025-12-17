"use client";

/**
 * Appearance Editor Component
 * 
 * Client-side editor for storefront customization with draft/publish workflow.
 * Provides tabbed interface for different sections.
 */

import { useState, useCallback, useEffect, useRef } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  Save,
  Upload,
  Trash2,
  Clock,
  Eye,
  FileText
} from "lucide-react";
import { cn } from "@/lib/utils";
import { parseStorefrontConfig, getDefaultNewsletterSection, getDefaultTestimonialsSection, getDefaultBrandsSection } from "@/lib/storefront/defaults";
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
  const [isPublishing, setIsPublishing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [isDraft, setIsDraft] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftVersion, setDraftVersion] = useState<number>(1);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  
  // Auto-save timer ref
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load draft on mount
  useEffect(() => {
    const loadDraft = async () => {
      try {
        const response = await fetch(`/api/stores/${storeId}/storefront/draft`);
        if (response.ok) {
          const data = await response.json();
          if (data.isDraft) {
            setConfig(data.config);
            setIsDraft(true);
            setDraftId(data.draftId);
            setLastSaved(new Date(data.updatedAt));
            toast.info("Loaded draft configuration", {
              description: "You're editing a draft. Publish to make changes live."
            });
          } else {
            setConfig(data.config);
            setIsDraft(false);
          }
        }
      } catch (error) {
        console.error("Error loading draft:", error);
        // Continue with initialConfig if draft fetch fails
      }
    };

    loadDraft();
  }, [storeId]);

  // Auto-save effect (debounced 3 seconds)
  useEffect(() => {
    if (!hasChanges) return;

    // Clear existing timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    // Set new timer
    autoSaveTimerRef.current = setTimeout(() => {
      saveDraft(true); // Auto-save silently
    }, 3000);

    // Cleanup
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [config, hasChanges]);

  const updateConfig = useCallback((updates: Partial<StorefrontConfig>) => {
    setConfig((prev) => ({
      ...prev,
      ...updates,
    }));
    setHasChanges(true);
  }, []);

  const saveDraft = async (silent = false) => {
    setIsSaving(true);
    try {
      const response = await fetch(`/api/stores/${storeId}/storefront/draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          config,
          description: `Updated at ${new Date().toLocaleString()}`
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to save draft");
      }

      const data = await response.json();
      setIsDraft(true);
      setDraftId(data.draft.id);
      setDraftVersion(data.draft.version);
      setLastSaved(new Date(data.draft.updatedAt));
      setHasChanges(false);
      
      if (!silent) {
        toast.success("Draft saved successfully", {
          description: `Version ${data.draft.version}`
        });
      }
    } catch (error) {
      console.error("Save error:", error);
      if (!silent) {
        toast.error(error instanceof Error ? error.message : "Failed to save draft");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const publishChanges = async () => {
    setIsPublishing(true);
    try {
      if (!isDraft) {
        toast.error("No draft to publish");
        return;
      }

      const response = await fetch(`/api/stores/${storeId}/storefront/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to publish");
      }

      const data = await response.json();
      setIsDraft(false);
      setDraftId(null);
      setHasChanges(false);
      setShowPublishDialog(false);
      
      toast.success("Storefront published successfully!", {
        description: "Your changes are now live."
      });
    } catch (error) {
      console.error("Publish error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to publish");
    } finally {
      setIsPublishing(false);
    }
  };

  const discardDraft = async () => {
    setIsDiscarding(true);
    try {
      const response = await fetch(`/api/stores/${storeId}/storefront/draft`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to discard draft");
      }

      // Reload published config
      const publishedResponse = await fetch(`/api/stores/${storeId}/storefront`);
      if (publishedResponse.ok) {
        const publishedData = await publishedResponse.json();
        setConfig(parseStorefrontConfig(publishedData.storefrontConfig, storeName));
      }

      setIsDraft(false);
      setDraftId(null);
      setHasChanges(false);
      setShowDiscardDialog(false);
      
      toast.success("Draft discarded", {
        description: "Reverted to published configuration."
      });
    } catch (error) {
      console.error("Discard error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to discard draft");
    } finally {
      setIsDiscarding(false);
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
      {/* Status Bar - Draft/Published indicator */}
      <Card className="border-l-4" style={{ borderLeftColor: isDraft ? '#f59e0b' : '#22c55e' }}>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {isDraft ? (
                <>
                  <Badge variant="outline" className="gap-2 bg-amber-50 dark:bg-amber-950/20 border-amber-200">
                    <FileText className="h-3 w-3" />
                    Draft Mode
                  </Badge>
                  <Separator orientation="vertical" className="h-6 hidden sm:block" />
                  <div className="text-sm text-muted-foreground flex items-center gap-2">
                    <Clock className="h-3 w-3" />
                    {lastSaved && (
                      <span>Last saved: {lastSaved.toLocaleTimeString()}</span>
                    )}
                    {draftVersion > 1 && (
                      <Badge variant="secondary" className="ml-2">v{draftVersion}</Badge>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <Badge variant="outline" className="gap-2 bg-green-50 dark:bg-green-950/20 border-green-200">
                    <Eye className="h-3 w-3" />
                    Published
                  </Badge>
                  <span className="text-sm text-muted-foreground hidden sm:inline">
                    Editing live storefront configuration
                  </span>
                </>
              )}
            </div>
            
            <div className="flex items-center gap-2 flex-wrap">
              {isDraft && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDiscardDialog(true)}
                  disabled={isDiscarding || isSaving}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Discard Draft
                </Button>
              )}
              
              <Button
                variant="outline"
                size="sm"
                onClick={resetToDefaults}
                disabled={isResetting || isSaving || isPublishing}
              >
                {isResetting ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <RotateCcw className="h-4 w-4 mr-2" />
                )}
                Reset
              </Button>
              
              <Button
                variant={hasChanges ? "default" : "outline"}
                size="sm"
                onClick={() => saveDraft(false)}
                disabled={isSaving || !hasChanges}
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {hasChanges ? "Save Draft" : "Saved"}
              </Button>
              
              {isDraft && (
                <Button
                  size="sm"
                  onClick={() => setShowPublishDialog(true)}
                  disabled={isPublishing || hasChanges}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isPublishing ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  Publish
                </Button>
              )}
            </div>
          </div>
          
          {hasChanges && (
            <div className="mt-3 flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
              <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              <span>Auto-saving in 3 seconds...</span>
            </div>
          )}
        </CardContent>
      </Card>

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

      {/* Publish Confirmation Dialog */}
      <AlertDialog open={showPublishDialog} onOpenChange={setShowPublishDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish Storefront Changes?</AlertDialogTitle>
            <AlertDialogDescription>
              This will make your draft configuration live on your storefront. All customers will see the updated design immediately.
              {draftVersion > 1 && (
                <span className="block mt-2 p-2 bg-muted rounded text-sm">
                  Publishing draft version {draftVersion}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPublishing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={publishChanges}
              disabled={isPublishing}
              className="bg-green-600 hover:bg-green-700"
            >
              {isPublishing && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Publish Now
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Discard Draft Confirmation Dialog */}
      <AlertDialog open={showDiscardDialog} onOpenChange={setShowDiscardDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard Draft Changes?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete your draft and revert to the published configuration. This action cannot be undone.
              {draftVersion > 1 && (
                <span className="block mt-2 p-2 bg-destructive/10 rounded text-sm text-destructive">
                  Warning: You will lose {draftVersion} saved version(s) of this draft.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDiscarding}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={discardDraft}
              disabled={isDiscarding}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isDiscarding && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Discard Draft
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
