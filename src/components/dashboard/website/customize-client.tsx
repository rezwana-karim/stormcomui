"use client";

/**
 * Customize Page Client Component
 * 
 * Client-side component for website section customization.
 * Uses store context for store selection and redirects to appearance editor.
 */

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/components/store-context';
import { WebsiteBuilderHeader } from '@/components/dashboard/website/website-builder-header';
import { 
  IconPalette,
  IconPhoto,
  IconShoppingCart,
  IconStar,
  IconMail,
  IconBrandFacebook,
  IconFolder,
  IconLayout,
  IconArrowRight,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function CustomizeClient() {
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
        <Skeleton className="h-24 w-full rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <Skeleton className="h-6 w-32 mt-4" />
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
          title="Customize Your Website"
          description="Redirecting to appearance editor..."
        />
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  // Section editors available
  const sections = [
    {
      title: 'Hero Section',
      description: 'Customize the main banner with title, subtitle, and call-to-action',
      icon: IconPhoto,
      color: 'bg-blue-500',
    },
    {
      title: 'Theme & Colors',
      description: 'Adjust colors, fonts, and overall theme settings',
      icon: IconPalette,
      color: 'bg-purple-500',
    },
    {
      title: 'Category Pages',
      description: 'Design product category pages with filters, grids, and quick view',
      icon: IconFolder,
      color: 'bg-teal-500',
    },
    {
      title: 'Featured Products',
      description: 'Configure how products are displayed on the homepage',
      icon: IconShoppingCart,
      color: 'bg-green-500',
    },
    {
      title: 'Trust Badges',
      description: 'Add shipping, security, and guarantee badges',
      icon: IconStar,
      color: 'bg-orange-500',
    },
    {
      title: 'Newsletter',
      description: 'Set up email subscription form settings',
      icon: IconMail,
      color: 'bg-pink-500',
    },
    {
      title: 'Footer',
      description: 'Configure footer links, social media, and copyright',
      icon: IconBrandFacebook,
      color: 'bg-slate-500',
    },
  ];

  return (
    <div className="space-y-8">
      <WebsiteBuilderHeader 
        title="Customize Your Website"
        description="Edit sections and content to personalize your storefront"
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
                  Create a store to start customizing your website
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
              <IconLayout className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground mb-4">
                Select a store from the dropdown above to customize its sections
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Section Cards (read-only preview) */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Available Sections</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Select a store to customize these sections
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => (
            <Card 
              key={section.title} 
              className="opacity-75 hover:opacity-100 transition-opacity"
            >
              <CardHeader>
                <div className={`w-10 h-10 rounded-lg ${section.color} flex items-center justify-center text-white mb-2`}>
                  <section.icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-lg">{section.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{section.description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="text-center py-8">
        <p className="text-muted-foreground mb-4">
          Create or select a store to unlock all customization features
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
