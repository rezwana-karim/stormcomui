/**
 * Facebook Integration Settings Page
 * 
 * Comprehensive dashboard for managing Facebook Shop integration:
 * - Connection status and OAuth
 * - Catalog management
 * - Product sync
 * - Order import
 * - Messenger
 * - Analytics
 */

import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import dynamic from 'next/dynamic';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Package, 
  BarChart3,
  MessageSquare 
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

export const metadata: Metadata = {
  title: 'Facebook Integration | Settings | StormCom',
  description: 'Manage your Facebook Shop integration settings',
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
            include: {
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
    redirect('/login?callbackUrl=/settings/integrations/facebook');
  }

  const membership = await getIntegrationData(session.user.id);

  if (!membership?.organization?.store) {
    redirect('/onboarding?step=store');
  }

  const integration = membership.organization.store.facebookIntegration;
  const pendingOrders = integration?.orders || [];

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
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Facebook Integration</h1>
        <p className="text-muted-foreground">
          Manage your Facebook Shop, product sync, and order import settings.
        </p>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:grid-cols-none lg:inline-flex">
          <TabsTrigger value="overview" className="gap-2">
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">Overview</span>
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
          <FacebookDashboard integration={integration} />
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
          />
        </TabsContent>

        <TabsContent value="messenger" className="space-y-6">
          {integration?.messengerEnabled ? (
            <div className="text-center py-12">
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
            <div className="text-center py-12">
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
    </div>
  );
}
