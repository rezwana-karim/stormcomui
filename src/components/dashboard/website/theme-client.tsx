"use client";

/**
 * Theme Page Client Component
 * 
 * Client-side component for theme customization.
 * Uses store context for store selection and redirects to appearance editor.
 */

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/components/store-context';
import { WebsiteBuilderHeader } from '@/components/dashboard/website/website-builder-header';
import { getAllThemeTemplates } from '@/lib/storefront/theme-templates';
import { 
  IconPalette,
  IconLayout,
  IconArrowRight,
  IconExternalLink,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

export function ThemeClient() {
  const { store, stores, isLoading } = useStore();
  const router = useRouter();

  // Redirect to appearance editor if store is selected
  useEffect(() => {
    if (store && !isLoading) {
      router.push(`/dashboard/stores/${store.id}/appearance`);
    }
  }, [store, isLoading, router]);

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex justify-between">
          <div>
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
          <Skeleton className="h-10 w-[200px]" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <Skeleton className="h-32 w-full rounded-t-lg" />
              <CardContent className="pt-4">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-4 w-48 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // If redirecting, show loading
  if (store) {
    return (
      <div className="space-y-8">
        <WebsiteBuilderHeader 
          title="Theme & Colors"
          description="Redirecting to appearance editor..."
        />
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  // No store selected - show theme templates for browsing
  const templates = getAllThemeTemplates();

  return (
    <div className="space-y-8">
      <WebsiteBuilderHeader 
        title="Theme & Colors"
        description="Choose a theme and customize colors for your storefront"
      />

      {/* No Store Warning */}
      {stores.length === 0 && (
        <Card className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-amber-500 text-white">
                <IconLayout className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">No Store Available</h3>
                <p className="text-sm text-muted-foreground">
                  Create a store to customize your theme
                </p>
              </div>
              <Button asChild>
                <Link href="/dashboard/store-request">
                  Create Store
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {stores.length > 0 && (
        <Card className="bg-muted/50 border-dashed">
          <CardContent className="pt-6">
            <div className="text-center py-4">
              <IconPalette className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground mb-4">
                Select a store from the dropdown above to customize its theme
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Theme Templates Preview (read-only) */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Available Themes</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Select a store to apply and customize these themes
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <Card key={template.id} className="overflow-hidden opacity-75 hover:opacity-100 transition-opacity">
              {/* Color Preview */}
              <div className="h-32 flex">
                <div 
                  className="flex-1"
                  style={{ backgroundColor: template.theme.colors.primary }}
                />
                <div 
                  className="flex-1"
                  style={{ backgroundColor: template.theme.colors.secondary }}
                />
                <div 
                  className="flex-1"
                  style={{ backgroundColor: template.theme.colors.accent }}
                />
              </div>
              
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg capitalize">{template.name}</CardTitle>
                  {template.id === 'modern' && (
                    <Badge variant="secondary">Default</Badge>
                  )}
                </div>
                <CardDescription>{template.description}</CardDescription>
              </CardHeader>
              
              <CardContent>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Font: {template.theme.typography.fontFamily}</span>
                  <span>•</span>
                  <span>Layout: {template.theme.layout}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="text-center py-8">
        <p className="text-muted-foreground mb-4">
          Create or select a store to start customizing your theme
        </p>
        <Button asChild size="lg">
          <Link href="/dashboard/website">
            Go to Website Builder
            <IconArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
