/**
 * Store Domain Settings Page
 * 
 * Dashboard page for configuring store domain settings.
 * Handles subdomain display and custom domain management.
 */

import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { 
  IconWorld,
  IconArrowLeft,
  IconExternalLink,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import {
  SidebarInset,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { DomainSettings } from './domain-settings';

interface PageProps {
  params: Promise<{ storeId: string }>;
}

export const metadata: Metadata = {
  title: 'Domain Settings | Store',
  description: 'Configure your store domain and custom domain settings',
};

export default async function StoreDomainSettingsPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    notFound();
  }
  
  const { storeId } = await params;
  
  // Check organization membership (OWNER or ADMIN can access settings)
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
  
  // Check store staff access if not org-level member (only STORE_ADMIN can access domain settings)
  if (!hasAccess) {
    const staffAccess = await prisma.storeStaff.findFirst({
      where: {
        userId: session.user.id,
        storeId,
        isActive: true,
        role: 'STORE_ADMIN',
      },
    });
    hasAccess = !!staffAccess;
  }
  
  if (!hasAccess) {
    notFound();
  }
  
  // Get store details
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { 
      id: true, 
      name: true, 
      slug: true,
      subdomain: true,
      customDomain: true,
    },
  });
  
  if (!store) {
    notFound();
  }
  
  const platformDomain = process.env.NEXT_PUBLIC_APP_DOMAIN || 'codestormhub.live';
  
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
                        <IconWorld className="h-6 w-6 text-primary" />
                        <h1 className="text-2xl font-bold tracking-tight">Domain Settings</h1>
                      </div>
                      <p className="text-muted-foreground mt-1">
                        Configure domain settings for {store.name}
                      </p>
                    </div>
                    
                    {store.subdomain && (
                      <Button asChild variant="outline">
                        <Link 
                          href={`https://${store.subdomain}.${platformDomain}`} 
                          target="_blank"
                        >
                          <IconExternalLink className="h-4 w-4 mr-2" />
                          Visit Store
                        </Link>
                      </Button>
                    )}
                  </div>
                  
                  {/* Domain Settings */}
                  <Suspense fallback={<SettingsSkeleton />}>
                    <DomainSettings 
                      storeId={store.id} 
                      storeName={store.name}
                      storeSlug={store.slug}
                      subdomain={store.subdomain}
                      customDomain={store.customDomain}
                      platformDomain={platformDomain}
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

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
