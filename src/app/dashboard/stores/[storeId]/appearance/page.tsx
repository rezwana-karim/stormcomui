/**
 * Store Appearance Settings Page
 * 
 * Dashboard page for customizing storefront appearance.
 * Includes theme templates, hero section, discount banners, and trust badges.
 */

import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { 
  IconPalette, 
  IconArrowLeft,
  IconExternalLink,
  IconBrush,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import {
  SidebarInset,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { AppearanceEditor } from './appearance-editor';

interface PageProps {
  params: Promise<{ storeId: string }>;
}

export const metadata: Metadata = {
  title: 'Storefront Appearance | Store',
  description: 'Customize the appearance of your storefront',
};

export default async function StoreAppearancePage({ params }: PageProps) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    notFound();
  }
  
  const { storeId } = await params;
  
  // Check organization membership (OWNER or ADMIN can access)
  const orgMembership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
      role: { in: ['OWNER', 'ADMIN'] },
      organization: {
        store: { id: storeId }
      }
    },
  });
  
  let hasAccess = !!orgMembership;
  
  // Check store staff access if not org-level member
  if (!hasAccess) {
    const staffAccess = await prisma.storeStaff.findFirst({
      where: {
        userId: session.user.id,
        storeId,
        isActive: true,
        role: { in: ['STORE_ADMIN', 'CONTENT_MANAGER'] },
      },
    });
    hasAccess = !!staffAccess;
  }
  
  if (!hasAccess) {
    notFound();
  }
  
  // Get store details with storefront config
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { 
      id: true, 
      name: true, 
      slug: true,
      storefrontConfig: true,
    },
  });
  
  if (!store) {
    notFound();
  }
  
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="px-4 lg:px-6">
                <div className="flex flex-col gap-6">
                  {/* Header */}
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <Link 
                        href="/dashboard/stores" 
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2"
                      >
                        <IconArrowLeft className="h-4 w-4 mr-1" />
                        Back to stores
                      </Link>
                      <div className="flex items-center gap-2">
                        <IconPalette className="h-6 w-6 text-primary" />
                        <h1 className="text-2xl font-bold tracking-tight">Storefront Appearance</h1>
                      </div>
                      <p className="text-muted-foreground mt-1">
                        Customize the look and feel of {store.name}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button asChild>
                        <Link href={`/dashboard/stores/${store.id}/appearance/editor`}>
                          <IconBrush className="h-4 w-4 mr-2" />
                          Visual Editor
                        </Link>
                      </Button>
                      <Button asChild variant="outline">
                        <Link href={`/store/${store.slug}`} target="_blank">
                          <IconExternalLink className="h-4 w-4 mr-2" />
                          Preview Store
                        </Link>
                      </Button>
                    </div>
                  </div>
                  
                  {/* Appearance Editor */}
                  <Suspense fallback={<EditorSkeleton />}>
                    <AppearanceEditor 
                      storeId={store.id} 
                      storeName={store.name}
                      storeSlug={store.slug}
                      initialConfig={store.storefrontConfig}
                    />
                  </Suspense>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function EditorSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-32" />
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
