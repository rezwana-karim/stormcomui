"use client";

/**
 * Template Gallery Component
 * 
 * Interactive gallery for browsing and selecting templates.
 * Supports category/subcategory filtering and template preview.
 * Uses store context for applying templates to selected store.
 */

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useStore } from '@/components/store-context';
import { 
  IconShoppingCart,
  IconChefHat,
  IconBriefcase,
  IconPalette,
  IconArticle,
  IconApps,
  IconArrowLeft,
  IconCheck,
  IconEye,
  IconStar,
  IconSearch,
  IconSparkles,
  IconAlertCircle,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import type { TemplateCategory, TemplateSubcategory, StoreTemplate, TemplateCategorySlug } from '@/lib/templates/types';

// Category icon mapping
const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  'ecommerce': IconShoppingCart,
  'food-restaurant': IconChefHat,
  'services': IconBriefcase,
  'portfolio': IconPalette,
  'blog': IconArticle,
  'other': IconApps,
};

interface TemplateGalleryState {
  categories: TemplateCategory[];
  subcategories: TemplateSubcategory[];
  templates: Partial<StoreTemplate>[];
  selectedCategory: TemplateCategorySlug | null;
  selectedSubcategory: string | null;
  selectedTemplate: Partial<StoreTemplate> | null;
  isLoading: boolean;
  searchQuery: string;
}

export function TemplateGallery() {
  const { store, stores, isLoading: storeLoading } = useStore();
  
  const [state, setState] = useState<TemplateGalleryState>({
    categories: [],
    subcategories: [],
    templates: [],
    selectedCategory: null,
    selectedSubcategory: null,
    selectedTemplate: null,
    isLoading: true,
    searchQuery: '',
  });

  const [applyingTemplate, setApplyingTemplate] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Fetch categories on mount
  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/templates');
      if (!response.ok) throw new Error('Failed to fetch categories');
      const data = await response.json();
      setState(prev => ({
        ...prev,
        categories: data.categories,
        isLoading: false,
      }));
    } catch (error) {
      console.error('Error fetching categories:', error);
      toast.error('Failed to load template categories');
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const fetchSubcategories = useCallback(async (categorySlug: TemplateCategorySlug) => {
    setState(prev => ({ 
      ...prev, 
      isLoading: true, 
      selectedCategory: categorySlug,
      selectedSubcategory: null,
      templates: [],
    }));

    try {
      const response = await fetch(`/api/templates?category=${categorySlug}`);
      if (!response.ok) throw new Error('Failed to fetch subcategories');
      const data = await response.json();
      setState(prev => ({
        ...prev,
        subcategories: data.subcategories,
        isLoading: false,
      }));
    } catch (error) {
      console.error('Error fetching subcategories:', error);
      toast.error('Failed to load subcategories');
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, []);

  const fetchTemplates = useCallback(async (subcategorySlug: string) => {
    setState(prev => ({ 
      ...prev, 
      isLoading: true, 
      selectedSubcategory: subcategorySlug,
    }));

    try {
      const response = await fetch(`/api/templates?subcategory=${subcategorySlug}`);
      if (!response.ok) throw new Error('Failed to fetch templates');
      const data = await response.json();
      setState(prev => ({
        ...prev,
        templates: data.templates,
        isLoading: false,
      }));
    } catch (error) {
      console.error('Error fetching templates:', error);
      toast.error('Failed to load templates');
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, []);

  const handleApplyTemplate = async (template: Partial<StoreTemplate>) => {
    if (!template.slug) {
      toast.error('Invalid template');
      return;
    }

    // Use store from context
    if (!store) {
      toast.error('No store selected. Please select a store first.', {
        action: {
          label: 'Go to Website Builder',
          onClick: () => window.location.href = '/dashboard/website',
        },
      });
      return;
    }

    setApplyingTemplate(true);

    try {
      // Apply the template to the selected store
      const response = await fetch(`/api/stores/${store.id}/apply-template`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateSlug: template.slug,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to apply template');
      }

      toast.success(`Template "${template.name}" applied to ${store.name}!`, {
        action: {
          label: 'View Store',
          onClick: () => window.open(`/store/${store.slug}`, '_blank'),
        },
      });
      setState(prev => ({ ...prev, selectedTemplate: template }));
    } catch (error) {
      console.error('Error applying template:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to apply template');
    } finally {
      setApplyingTemplate(false);
    }
  };

  const goBack = () => {
    if (state.selectedSubcategory) {
      setState(prev => ({ 
        ...prev, 
        selectedSubcategory: null, 
        templates: [],
      }));
    } else if (state.selectedCategory) {
      setState(prev => ({ 
        ...prev, 
        selectedCategory: null, 
        subcategories: [],
      }));
    }
  };

  // Show loading state while store data is loading
  if (storeLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="h-48">
              <CardContent className="pt-6">
                <Skeleton className="h-12 w-12 rounded-lg" />
                <Skeleton className="h-6 w-32 mt-4" />
                <Skeleton className="h-4 w-48 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Render category selection
  if (!state.selectedCategory) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Choose Your Template</h1>
          <p className="text-muted-foreground mt-1">
            Select a category to browse templates designed for your business
          </p>
        </div>

        {/* Store Selection Alert */}
        {!store && stores.length === 0 && (
          <Alert variant="destructive">
            <IconAlertCircle className="h-4 w-4" />
            <AlertTitle>No Store Available</AlertTitle>
            <AlertDescription className="flex items-center justify-between">
              <span>You need to create a store before you can apply templates.</span>
              <Button asChild size="sm" variant="outline" className="ml-4">
                <Link href="/dashboard/store-request">Create Store</Link>
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {!store && stores.length > 0 && (
          <Alert>
            <IconAlertCircle className="h-4 w-4" />
            <AlertTitle>No Store Selected</AlertTitle>
            <AlertDescription>
              Please select a store from the dropdown in the website builder to apply templates.
            </AlertDescription>
          </Alert>
        )}

        {store && (
          <Alert className="border-primary/20 bg-primary/5">
            <IconCheck className="h-4 w-4 text-primary" />
            <AlertTitle className="text-primary">Selected Store: {store.name}</AlertTitle>
            <AlertDescription>
              Templates will be applied to this store. You can change the store from the website builder page.
            </AlertDescription>
          </Alert>
        )}

        {/* Search */}
        <div className="flex items-center gap-4 max-w-md">
          <div className="relative flex-1">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search templates..."
              className="pl-10"
              value={state.searchQuery}
              onChange={(e) => setState(prev => ({ ...prev, searchQuery: e.target.value }))}
            />
          </div>
        </div>

        {/* Category Grid */}
        {state.isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="h-48">
                <CardContent className="pt-6">
                  <Skeleton className="h-12 w-12 rounded-lg" />
                  <Skeleton className="h-6 w-32 mt-4" />
                  <Skeleton className="h-4 w-48 mt-2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {state.categories.map((category) => {
              const Icon = categoryIcons[category.slug] || IconApps;
              return (
                <Card 
                  key={category.id}
                  className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50 group"
                  onClick={() => fetchSubcategories(category.slug)}
                >
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <Icon className="h-6 w-6" />
                    </div>
                    <CardTitle className="mt-4">{category.name}</CardTitle>
                    <CardDescription>{category.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{category.subcategoriesCount || 0} subcategories</span>
                      <span>•</span>
                      <span>{category.templatesCount || 0} templates</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Render subcategory selection
  if (!state.selectedSubcategory) {
    const selectedCategoryData = state.categories.find(c => c.slug === state.selectedCategory);
    
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={goBack}>
            <IconArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{selectedCategoryData?.name}</h1>
            <p className="text-muted-foreground mt-1">
              Choose a subcategory to see available templates
            </p>
          </div>
        </div>

        {/* Subcategory Grid */}
        {state.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Card key={i} className="h-32">
                <CardContent className="pt-6">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-4 w-24 mt-2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {state.subcategories.map((subcategory) => (
              <Card 
                key={subcategory.id}
                className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50"
                onClick={() => fetchTemplates(subcategory.slug)}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{subcategory.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {subcategory.description}
                  </p>
                  <Badge variant="secondary" className="mt-2">
                    {subcategory.templatesCount || 0} templates
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Render template selection
  const selectedSubcategoryData = state.subcategories.find(s => s.slug === state.selectedSubcategory);

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={goBack}>
          <IconArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{selectedSubcategoryData?.name} Templates</h1>
          <p className="text-muted-foreground mt-1">
            Select a template to preview and apply to your store
          </p>
        </div>
      </div>

      {/* Template Grid */}
      {state.isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <Skeleton className="h-48 w-full rounded-t-lg" />
              <CardHeader>
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : state.templates.length === 0 ? (
        <Card className="p-12 text-center">
          <IconSparkles className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">No Templates Found</h3>
          <p className="text-muted-foreground mt-2">
            We&apos;re working on adding more templates for this category.
          </p>
          <Button variant="outline" className="mt-4" onClick={goBack}>
            Browse Other Categories
          </Button>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {state.templates.map((template) => (
            <Card key={template.id} className="overflow-hidden group">
              {/* Template Preview Image */}
              <div className="relative h-48 bg-gradient-to-br from-muted to-muted/50 overflow-hidden">
                {template.thumbnailUrl ? (
                  <Image
                    src={template.thumbnailUrl}
                    alt={template.name || 'Template'}
                    fill
                    className="object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div 
                      className="w-full h-full"
                      style={{
                        background: template.storefrontConfig?.theme?.colors?.primary 
                          ? `linear-gradient(135deg, ${template.storefrontConfig.theme.colors.primary}20 0%, ${template.storefrontConfig.theme.colors.secondary}20 100%)`
                          : undefined,
                      }}
                    >
                      <div className="absolute inset-0 flex items-center justify-center">
                        <IconPalette className="h-16 w-16 text-muted-foreground/30" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Overlay with actions */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Dialog open={showPreview} onOpenChange={setShowPreview}>
                    <DialogTrigger asChild>
                      <Button 
                        variant="secondary" 
                        size="sm"
                        onClick={() => setState(prev => ({ ...prev, selectedTemplate: template }))}
                      >
                        <IconEye className="h-4 w-4 mr-2" />
                        Preview
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
                      <DialogHeader>
                        <DialogTitle>{state.selectedTemplate?.name}</DialogTitle>
                        <DialogDescription>
                          {state.selectedTemplate?.description}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="py-4">
                        {/* Live Template Preview */}
                        <div className="rounded-lg border bg-muted/30 overflow-hidden">
                          <div className="h-8 bg-muted border-b flex items-center gap-2 px-3">
                            <div className="flex gap-1.5">
                              <div className="w-3 h-3 rounded-full bg-red-400" />
                              <div className="w-3 h-3 rounded-full bg-yellow-400" />
                              <div className="w-3 h-3 rounded-full bg-green-400" />
                            </div>
                            <div className="flex-1 mx-4">
                              <div className="bg-background rounded-md px-3 py-1 text-xs text-muted-foreground truncate max-w-md">
                                Preview: {state.selectedTemplate?.name}
                              </div>
                            </div>
                          </div>
                          {store?.slug ? (
                            <iframe
                              src={`/store/${store.slug}?preview=true&template=${state.selectedTemplate?.slug || ''}`}
                              className="w-full h-[400px] border-0"
                              title={`Preview of ${state.selectedTemplate?.name}`}
                            />
                          ) : (
                            <div className="w-full h-[400px] flex flex-col items-center justify-center bg-muted/50">
                              <p className="text-muted-foreground mb-4">No store available for preview</p>
                              <Button variant="outline" size="sm" asChild>
                                <Link href="/dashboard/website/stores/new">Create a Store</Link>
                              </Button>
                            </div>
                          )}
                        </div>
                        {state.selectedTemplate?.demoUrl && (
                          <div className="mt-3 text-center">
                            <Button variant="outline" size="sm" asChild>
                              <Link href={state.selectedTemplate.demoUrl} target="_blank">
                                Open Full Demo in New Tab
                              </Link>
                            </Button>
                          </div>
                        )}

                        {/* Features */}
                        {state.selectedTemplate?.features && state.selectedTemplate.features.length > 0 && (
                          <div className="mt-6">
                            <h4 className="font-semibold mb-3">Features</h4>
                            <div className="grid gap-2 sm:grid-cols-2">
                              {state.selectedTemplate.features.map((feature) => (
                                <div key={feature.id} className="flex items-start gap-2">
                                  <IconCheck className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                                  <div>
                                    <p className="font-medium text-sm">{feature.name}</p>
                                    {feature.description && (
                                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Color Schemes */}
                        {state.selectedTemplate?.colorSchemes && state.selectedTemplate.colorSchemes.length > 0 && (
                          <div className="mt-6">
                            <h4 className="font-semibold mb-3">Available Color Schemes</h4>
                            <div className="flex gap-3">
                              {state.selectedTemplate.colorSchemes.map((scheme) => (
                                <div 
                                  key={scheme.id} 
                                  className="flex items-center gap-2 p-2 rounded-lg border hover:border-primary cursor-pointer"
                                >
                                  <div className="flex">
                                    <div 
                                      className="w-6 h-6 rounded-l" 
                                      style={{ backgroundColor: scheme.primary }}
                                    />
                                    <div 
                                      className="w-6 h-6" 
                                      style={{ backgroundColor: scheme.secondary }}
                                    />
                                    <div 
                                      className="w-6 h-6 rounded-r" 
                                      style={{ backgroundColor: scheme.accent }}
                                    />
                                  </div>
                                  <span className="text-sm">{scheme.name}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowPreview(false)}>
                          Cancel
                        </Button>
                        <Button 
                          onClick={() => {
                            if (state.selectedTemplate) {
                              handleApplyTemplate(state.selectedTemplate);
                              setShowPreview(false);
                            }
                          }}
                          disabled={applyingTemplate}
                        >
                          {applyingTemplate ? 'Applying...' : 'Apply Template'}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  <Button 
                    size="sm"
                    onClick={() => handleApplyTemplate(template)}
                    disabled={applyingTemplate}
                  >
                    <IconCheck className="h-4 w-4 mr-2" />
                    Apply
                  </Button>
                </div>

                {/* Badges */}
                <div className="absolute top-2 left-2 flex gap-2">
                  {template.isFeatured && (
                    <Badge className="bg-amber-500">
                      <IconStar className="h-3 w-3 mr-1" />
                      Featured
                    </Badge>
                  )}
                  {template.isPremium && (
                    <Badge variant="secondary">Premium</Badge>
                  )}
                </div>
              </div>

              <CardHeader>
                <CardTitle className="text-lg">{template.name}</CardTitle>
                <CardDescription className="line-clamp-2">
                  {template.shortDescription || template.description}
                </CardDescription>
              </CardHeader>

              <CardContent>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-1 text-muted-foreground">
                    {template.rating ? (
                      <>
                        <IconStar className="h-4 w-4 fill-amber-400 text-amber-400" />
                        <span>{template.rating.toFixed(1)}</span>
                        <span>({template.reviewCount})</span>
                      </>
                    ) : (
                      <span>No reviews yet</span>
                    )}
                  </div>
                  <div className="text-muted-foreground">
                    {template.usageCount || 0} uses
                  </div>
                </div>

                {/* Tags */}
                {template.tags && template.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {template.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                    {template.tags.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{template.tags.length - 3}
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
