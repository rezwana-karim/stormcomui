"use client";

/**
 * Preview Page Client Component
 * 
 * Client-side component for previewing storefront.
 * Uses store context for store selection.
 */

import Link from 'next/link';
import { useStore } from '@/components/store-context';
import { WebsiteBuilderHeader } from '@/components/dashboard/website/website-builder-header';
import { PreviewFrame } from '@/components/dashboard/website/preview-frame';
import { 
  IconEye,
  IconLayout,
  IconArrowRight,
  IconExternalLink,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function PreviewClient() {
  const { store, stores, isLoading } = useStore();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between">
          <div>
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
          <Skeleton className="h-10 w-[200px]" />
        </div>
        <Skeleton className="h-[600px] w-full rounded-lg" />
      </div>
    );
  }

  if (!store && stores.length === 0) {
    return (
      <div className="space-y-8">
        <WebsiteBuilderHeader 
          title="Preview Website"
          description="See how your storefront looks on different devices"
        />

        {/* No Store Warning */}
        <Card className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-amber-500 text-white">
                <IconLayout className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">No Store Available</h3>
                <p className="text-sm text-muted-foreground">
                  Create a store to preview your website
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

        <div className="text-center py-12">
          <IconEye className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground mb-4">
            No store to preview
          </p>
          <Button asChild size="lg">
            <Link href="/dashboard/store-request">
              Get Started
              <IconArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="space-y-8">
        <WebsiteBuilderHeader 
          title="Preview Website"
          description="See how your storefront looks on different devices"
        />

        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <IconEye className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground mb-4">
                Select a store from the dropdown above to preview
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Preview: {store.name}</h1>
          <p className="text-muted-foreground mt-1">
            Preview how your storefront looks on different devices
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/dashboard/stores/${store.id}/appearance`}>
              Customize
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href={`/store/${store.slug}`} target="_blank">
              <IconExternalLink className="mr-2 h-4 w-4" />
              Open in New Tab
            </Link>
          </Button>
        </div>
      </div>

      <PreviewFrame storeSlug={store.slug} storeName={store.name} />
    </div>
  );
}
