/**
 * Facebook Shop Integration Settings Page
 * 
 * Main dashboard page for managing Facebook Shop integration.
 * Displays connection status, product sync, orders, messages, and settings.
 * 
 * @module app/dashboard/integrations/facebook/page
 */

import { Suspense } from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getCurrentOrganizationId } from '@/lib/get-current-user';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { ConnectionStatus } from "@/components/integrations/facebook/connection-status";
import { ProductSyncStatus } from "@/components/integrations/facebook/product-sync-status";
import { FacebookOrdersList } from "@/components/integrations/facebook/facebook-orders-list";
import { FacebookMessagesList } from "@/components/integrations/facebook/facebook-messages-list";
import { SyncLogsTable } from "@/components/integrations/facebook/sync-logs-table";
import { OrganizationSelector } from "@/components/organization-selector";
import Link from "next/link";

export const metadata = {
  title: 'Facebook Shop Integration | Dashboard',
  description: 'Manage your Facebook Shop integration',
};

async function FacebookIntegrationContent() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    redirect('/login');
  }

  // Get current organization context (REQUIRED for multi-tenant queries)
  const organizationId = await getCurrentOrganizationId();
  
  if (!organizationId) {
    redirect('/onboarding');
  }

  // Fetch Facebook integration directly from database (Server Component)
  let integration = null;
  let products: any[] = [];
  let orders: any[] = [];
  let messages: any[] = [];
  let logs: any[] = [];

  try {
    // Get store for current organization
    const store = await prisma.store.findFirst({
      where: {
        organizationId,
      },
      include: {
        facebookIntegration: true,
      },
    });

    if (!store) {
      console.error('No store found for organization:', organizationId);
      // Show not connected message
    } else if (store.facebookIntegration) {
      // Integration exists, fetch related data
      integration = {
        id: store.facebookIntegration.id,
        pageName: store.facebookIntegration.pageName,
        pageId: store.facebookIntegration.pageId,
        catalogId: store.facebookIntegration.catalogId,
        catalogName: store.facebookIntegration.catalogName,
        isActive: store.facebookIntegration.isActive,
        lastSyncAt: store.facebookIntegration.lastSyncAt,
        createdAt: store.facebookIntegration.createdAt,
      };

      // Fetch products, orders, messages, logs from database
      const [
        productsData,
        ordersData,
        messagesData,
        logsData,
      ] = await Promise.all([
        prisma.facebookProduct.findMany({
          where: { integrationId: store.facebookIntegration.id },
          take: 50,
          orderBy: { updatedAt: 'desc' },
          include: {
            product: {
              select: {
                name: true,
                sku: true,
                images: true,
                price: true,
              },
            },
          },
        }),
        prisma.facebookOrder.findMany({
          where: { integrationId: store.facebookIntegration.id },
          take: 20,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.facebookMessage.findMany({
          where: { integrationId: store.facebookIntegration.id },
          take: 20,
          orderBy: { timestamp: 'desc' },
        }),
        prisma.facebookSyncLog.findMany({
          where: { integrationId: store.facebookIntegration.id },
          take: 50,
          orderBy: { createdAt: 'desc' },
        }),
      ]);

      // Transform to expected format
      products = productsData.map((p) => ({
        id: p.id,
        productId: p.productId,
        facebookProductId: p.facebookProductId,
        name: p.product.name,
        sku: p.product.sku,
        image: p.product.images ? JSON.parse(p.product.images as string)[0] : null,
        price: p.product.price,
        syncStatus: p.syncStatus,
        lastSyncedAt: p.lastSyncedAt,
      }));

      orders = ordersData.map((o) => ({
        id: o.id,
        facebookOrderId: o.facebookOrderId,
        buyerName: o.buyerName,
        buyerEmail: o.buyerEmail,
        totalAmount: o.totalAmount,
        currency: o.currency,
        status: o.facebookStatus,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt,
      }));

      messages = messagesData.map((m) => ({
        id: m.id,
        facebookMessageId: m.facebookMessageId,
        conversationId: m.conversationId,
        senderId: m.senderId,
        senderName: m.senderName,
        messageText: m.messageText,
        timestamp: m.timestamp,
        isRead: m.isRead,
        isReplied: m.isReplied,
      }));

      logs = logsData.map((l) => ({
        id: l.id,
        operation: l.operation,
        entityType: l.entityType,
        entityId: l.entityId,
        externalId: l.externalId,
        status: l.status,
        errorMessage: l.errorMessage,
        createdAt: l.createdAt,
      }));
    }
  } catch (error) {
    console.error('Error fetching Facebook integration data:', error);
  }

  // If no integration, show not connected message
  if (!integration) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <AlertCircle className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-2xl font-semibold">Facebook Shop Not Connected</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Connect your Facebook Business Page to start selling on Facebook and Instagram.
        </p>
        <Link href="/dashboard/integrations">
          <Button>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Integrations
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ConnectionStatus integration={integration} />

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="products">Products</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Your Facebook Shop is {integration.isActive ? 'connected and syncing' : 'connected but inactive'}. 
              {integration.lastSyncAt && ` Last sync was ${new Date(integration.lastSyncAt).toLocaleString()}.`}
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-2">Recent Activity</h3>
              <SyncLogsTable logs={logs.slice(0, 10)} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="products" className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold mb-2">Product Sync Status</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Manage which products are synced to your Facebook Shop. Products marked as synced are visible to customers on Facebook and Instagram.
            </p>
            <ProductSyncStatus products={products} />
          </div>
        </TabsContent>

        <TabsContent value="orders" className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold mb-2">Facebook Orders</h3>
            <p className="text-sm text-muted-foreground mb-4">
              View and manage orders placed through Facebook and Instagram shops.
            </p>
            <FacebookOrdersList orders={orders} />
          </div>
        </TabsContent>

        <TabsContent value="messages" className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold mb-2">Customer Messages</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Respond to customer inquiries from Facebook Messenger.
            </p>
            <FacebookMessagesList messages={messages} />
          </div>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold mb-2">Integration Settings</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Manage your Facebook Shop integration settings.
            </p>
            
            <div className="space-y-6">
              <div className="border rounded-lg p-4">
                <h4 className="font-medium mb-2">Connected Page</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  {integration.pageName}
                </p>
                <Button variant="outline" size="sm" disabled>
                  Change Page
                </Button>
              </div>

              <div className="border rounded-lg p-4">
                <h4 className="font-medium mb-2">Catalog Information</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  {integration.catalogName || 'Not configured'}
                </p>
                {integration.catalogId && (
                  <p className="text-xs text-muted-foreground">
                    Catalog ID: {integration.catalogId}
                  </p>
                )}
              </div>

              <div className="border rounded-lg p-4">
                <h4 className="font-medium mb-2">Webhook Status</h4>
                <div className="flex items-center gap-2 mb-4">
                  <div className={`h-2 w-2 rounded-full ${integration.isActive ? 'bg-green-500' : 'bg-yellow-500'}`} />
                  <p className="text-sm text-muted-foreground">
                    {integration.isActive ? 'Active and receiving events' : 'Inactive'}
                  </p>
                </div>
                <Button variant="outline" size="sm" disabled>
                  Test Webhook
                </Button>
              </div>

              <div className="border border-destructive rounded-lg p-4">
                <h4 className="font-medium mb-2 text-destructive">Disconnect Facebook Shop</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  This will stop syncing products and orders. Your Facebook Shop will remain active but won&apos;t be managed from StormCom.
                </p>
                <Button variant="destructive" size="sm" disabled>
                  Disconnect Integration
                </Button>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default async function FacebookIntegrationPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/login');
  }

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "calc(var(--spacing) * 72)",
        "--header-height": "calc(var(--spacing) * 12)",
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
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Button variant="ghost" size="icon" asChild>
                        <Link href="/dashboard/integrations">
                          <ArrowLeft className="h-4 w-4" />
                        </Link>
                      </Button>
                      <div>
                        <h1 className="text-3xl font-bold tracking-tight">Facebook Shop</h1>
                        <p className="text-muted-foreground">
                          Manage your Facebook and Instagram shop integration
                        </p>
                      </div>
                    </div>
                    
                    {/* Organization Selector - reload page when changed for fresh Server Component data */}
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-muted-foreground">Organization:</span>
                      <OrganizationSelector reloadOnChange={true} />
                    </div>
                  </div>

                  <Suspense fallback={<div>Loading integration details...</div>}>
                    <FacebookIntegrationContent />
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
