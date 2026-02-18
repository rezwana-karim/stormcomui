/**
 * Facebook Integration Dashboard Page
 * 
 * Comprehensive dashboard for managing Facebook Shop integration:
 * - Connection status and OAuth
 * - Catalog management and product sync
 * - Order import from Facebook/Instagram
 * - Messenger integration
 * - Analytics and performance tracking
 */

import { Suspense } from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import dynamic from 'next/dynamic';
import { prisma } from '@/lib/prisma';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import { Skeleton } from '@/components/ui/skeleton';
import {
  SidebarInset,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Package, 
  BarChart3,
  MessageSquare,
  Zap,
} from 'lucide-react';

const FacebookDashboard = dynamic(
  () => import('@/components/integrations/facebook/dashboard').then(mod => mod.FacebookDashboard),
  { loading: () => <div className="space-y-4"><Skeleton className="h-48 w-full" /><Skeleton className="h-32 w-full" /></div> }
);

const FacebookOrderImport = dynamic(
  () => import('@/components/integrations/facebook/order-import').then(mod => mod.FacebookOrderImport),
  { loading: () => <Skeleton className="h-64 w-full" /> }
);

const FacebookCatalogSync = dynamic(
  () => import('@/components/integrations/facebook/catalog-sync').then(mod => mod.FacebookCatalogSync),
  { loading: () => <Skeleton className="h-64 w-full" /> }
);

const FacebookAnalytics = dynamic(
  () => import('@/components/integrations/facebook/analytics').then(mod => mod.FacebookAnalytics),
  { loading: () => <Skeleton className="h-64 w-full" /> }
);

const ConversionsDashboard = dynamic(
  () => import('@/components/integrations/facebook/conversions-dashboard').then(mod => mod.ConversionsDashboard),
  { loading: () => <Skeleton className="h-64 w-full" /> }
);

export const metadata = {
  title: 'Facebook Shop Integration | Dashboard | StormCom',
  description: 'Manage your Facebook Shop integration, product sync, and order import',
};

async function getIntegrationData(userId: string) {
  // Get user's organization with store and Facebook integration
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
      OR: [
        { role: 'OWNER' },
        { role: 'ADMIN' },
        { role: 'STORE_ADMIN' },
      ],
    },
    include: {
      organization: {
        include: {
          store: {
            select: {
              id: true,
              country: true, // Include country for regional awareness
              facebookIntegration: {
                include: {
                  facebookProducts: {
                    select: {
                      id: true,
                      syncStatus: true,
                      lastSyncAt: true,
                    },
                  },
                  orders: {
                    where: {
                      importStatus: { in: ['pending', 'error'] },
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 50,
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  return membership;
}

export default async function FacebookIntegrationPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/dashboard/integrations/facebook');
  }

  const membership = await getIntegrationData(session.user.id);

  if (!membership?.organization?.store) {
    redirect('/onboarding?step=store');
  }

  const integration = membership.organization.store.facebookIntegration;
  const pendingOrders = integration?.orders || [];
  // Get store country for regional availability checks (default to BD for this deployment)
  const storeCountry = membership.organization.store.country || 'BD';

  // Calculate sync stats
  const syncStats = integration?.facebookProducts?.reduce(
    (acc, product) => {
      acc.total++;
      if (product.syncStatus === 'synced') acc.synced++;
      else if (product.syncStatus === 'error') acc.errors++;
      else acc.pending++;
      return acc;
    },
    { total: 0, synced: 0, pending: 0, errors: 0 }
  ) || { total: 0, synced: 0, pending: 0, errors: 0 };

  return (
    <SidebarProvider
      style={{
        '--sidebar-width': 'calc(var(--spacing) * 72)',
        '--header-height': 'calc(var(--spacing) * 12)',
      } as React.CSSProperties}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="px-4 lg:px-6">
                <div className="space-y-6">
                  <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-bold tracking-tight">
                      Facebook Integration
                    </h1>
                    <p className="text-muted-foreground">
                      Manage your Facebook Shop, product sync, and order import settings.
                    </p>
                  </div>

                  <Suspense fallback={<div className="animate-pulse h-96 bg-muted rounded-lg" />}>
                    <Tabs defaultValue="overview" className="space-y-6">
                      <TabsList className="grid w-full grid-cols-6 lg:w-auto lg:grid-cols-none lg:inline-flex">
                        <TabsTrigger value="overview" className="gap-2">
                          <LayoutDashboard className="h-4 w-4" />
                          <span className="hidden sm:inline">Overview</span>
                        </TabsTrigger>
                        <TabsTrigger value="conversions" className="gap-2">
                          <Zap className="h-4 w-4" />
                          <span className="hidden sm:inline">Conversions</span>
                        </TabsTrigger>
                        <TabsTrigger value="catalog" className="gap-2">
                          <ShoppingBag className="h-4 w-4" />
                          <span className="hidden sm:inline">Catalog</span>
                        </TabsTrigger>
                        <TabsTrigger value="orders" className="gap-2">
                          <Package className="h-4 w-4" />
                          <span className="hidden sm:inline">Orders</span>
                          {pendingOrders.length > 0 && (
                            <span className="ml-1 rounded-full bg-orange-500 px-2 py-0.5 text-xs text-white">
                              {pendingOrders.length}
                            </span>
                          )}
                        </TabsTrigger>
                        <TabsTrigger value="messenger" className="gap-2">
                          <MessageSquare className="h-4 w-4" />
                          <span className="hidden sm:inline">Messenger</span>
                        </TabsTrigger>
                        <TabsTrigger value="analytics" className="gap-2">
                          <BarChart3 className="h-4 w-4" />
                          <span className="hidden sm:inline">Analytics</span>
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="overview" className="space-y-6">
                        <FacebookDashboard 
                          integration={integration}
                          countryCode={storeCountry}
                        />
                      </TabsContent>

                      <TabsContent value="conversions" className="space-y-6">
                        <ConversionsDashboard 
                          integrationId={integration?.id}
                          countryCode={storeCountry}
                        />
                      </TabsContent>

                      <TabsContent value="catalog" className="space-y-6">
                        <FacebookCatalogSync 
                          integration={integration}
                          syncStats={syncStats}
                        />
                      </TabsContent>

                      <TabsContent value="orders" className="space-y-6">
                        <FacebookOrderImport 
                          integration={integration}
                          pendingOrders={pendingOrders}
                          countryCode={storeCountry}
                        />
                      </TabsContent>

                      <TabsContent value="messenger" className="space-y-6">
                        {integration?.messengerEnabled ? (
                          <div className="text-center py-12 border rounded-lg bg-card">
                            <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h3 className="mt-4 text-lg font-semibold">Messenger Inbox</h3>
                            <p className="text-muted-foreground">
                              View and respond to customer messages from Facebook Messenger.
                            </p>
                            <a 
                              href="/dashboard/messenger"
                              className="mt-4 inline-flex items-center text-primary hover:underline"
                            >
                              Open Messenger Inbox →
                            </a>
                          </div>
                        ) : (
                          <div className="text-center py-12 border rounded-lg bg-card">
                            <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h3 className="mt-4 text-lg font-semibold">Messenger Not Enabled</h3>
                            <p className="text-muted-foreground">
                              Enable Messenger integration to chat with customers directly.
                            </p>
                          </div>
                        )}
                      </TabsContent>

                      <TabsContent value="analytics" className="space-y-6">
                        <FacebookAnalytics 
                          integrationId={integration?.id}
                        />
                      </TabsContent>
                    </Tabs>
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
