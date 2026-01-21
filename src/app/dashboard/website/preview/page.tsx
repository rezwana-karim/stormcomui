/**
 * Website Preview Page
 * 
 * Live preview of the storefront with device size switching.
 */

import { Suspense } from 'react';
import { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { 
  IconEye,
  IconLayout,
  IconArrowRight,
  IconExternalLink,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import {
  SidebarInset,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { PreviewFrame } from '@/components/dashboard/website/preview-frame';

export const metadata: Metadata = {
  title: 'Preview | Website Builder',
  description: 'Preview your storefront on different devices',
};

async function getActiveStore(userId: string) {
  const storeStaff = await prisma.storeStaff.findFirst({
    where: {
      userId,
      isActive: true,
    },
    include: {
      store: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return storeStaff?.store || null;
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-[600px] w-full rounded-lg" />
    </div>
  );
}

async function PreviewContent() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  const store = await getActiveStore(session.user.id);

  if (!store) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Preview Website</h1>
          <p className="text-muted-foreground mt-1">
            See how your storefront looks on different devices
          </p>
        </div>

        {/* No Store Warning */}
        <Card className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-amber-500 text-white">
                <IconLayout className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">No Store Selected</h3>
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Preview: {store.name}</h1>
          <p className="text-muted-foreground mt-1">
            Preview how your storefront looks on different devices
          </p>
        </div>
        <Button asChild>
          <Link href={`/store/${store.slug}`} target="_blank">
            <IconExternalLink className="mr-2 h-4 w-4" />
            Open in New Tab
          </Link>
        </Button>
      </div>

      <PreviewFrame storeSlug={store.slug} storeName={store.name} />
    </div>
  );
}

export default async function PreviewPage() {
  return (
    <SidebarProvider>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <main className="flex-1 p-6">
          <Suspense fallback={<LoadingSkeleton />}>
            <PreviewContent />
          </Suspense>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
