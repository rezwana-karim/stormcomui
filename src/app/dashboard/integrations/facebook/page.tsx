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
import Link from "next/link";

export const metadata = {
  title: 'Facebook Shop Integration | Dashboard',
  description: 'Manage your Facebook Shop integration',
};

// Mock data - In production, fetch from API with proper multi-tenancy
const mockIntegration = {
  id: 'fb-int-1',
  pageName: 'StormCom Demo Store',
  pageId: '123456789',
  status: 'active' as const,
  lastSyncedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  syncStats: {
    products: 42,
    orders: 18,
    messages: 5,
  },
};

const mockProducts = [
  {
    id: 'prod-1',
    name: 'Premium Wireless Headphones',
    sku: 'WH-001',
    thumbnail: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100&h=100&fit=crop',
    facebookSyncStatus: 'synced' as const,
    lastSyncedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    facebookProductId: 'fb-prod-001',
  },
  {
    id: 'prod-2',
    name: 'Smart Watch Pro',
    sku: 'SW-002',
    thumbnail: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=100&h=100&fit=crop',
    facebookSyncStatus: 'pending' as const,
  },
  {
    id: 'prod-3',
    name: 'Bluetooth Speaker',
    sku: 'BS-003',
    facebookSyncStatus: 'failed' as const,
  },
  {
    id: 'prod-4',
    name: 'USB-C Cable 6ft',
    sku: 'UC-004',
    facebookSyncStatus: 'not_synced' as const,
  },
];

const mockOrders = [
  {
    id: 'order-1',
    facebookOrderId: 'FB-2024-001',
    customerName: 'John Doe',
    totalAmount: 149.99,
    currency: 'USD',
    status: 'processing' as const,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'order-2',
    facebookOrderId: 'FB-2024-002',
    customerName: 'Jane Smith',
    totalAmount: 89.50,
    currency: 'USD',
    status: 'completed' as const,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
];

const mockMessages = [
  {
    id: 'msg-1',
    facebookUserId: 'fb-user-123',
    customerName: 'Sarah Johnson',
    message: 'Hi! Is this product still available? I\'d like to order 2 units.',
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    isRead: false,
    hasReplied: false,
  },
  {
    id: 'msg-2',
    facebookUserId: 'fb-user-456',
    customerName: 'Mike Wilson',
    message: 'What are the shipping options for international orders?',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    isRead: true,
    hasReplied: true,
  },
];

const mockLogs = [
  {
    id: 'log-1',
    operation: 'CREATE_PRODUCT' as const,
    entityType: 'Product',
    entityName: 'Premium Wireless Headphones',
    status: 'success' as const,
    createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'log-2',
    operation: 'SYNC_ORDER' as const,
    entityType: 'Order',
    entityName: 'FB-2024-001',
    status: 'success' as const,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'log-3',
    operation: 'UPDATE_PRODUCT' as const,
    entityType: 'Product',
    entityName: 'Bluetooth Speaker',
    status: 'failed' as const,
    error: 'Facebook API Error: Invalid product category. Please select a valid category from the catalog.',
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
  },
];

async function FacebookIntegrationContent() {
  // In production, fetch data with proper multi-tenancy filtering
  // const integration = await fetchFacebookIntegration(storeId);
  // const products = await fetchProducts(storeId);
  // etc.

  return (
    <div className="space-y-6">
      <ConnectionStatus integration={mockIntegration} />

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
              Your Facebook Shop is connected and syncing. Last sync was 2 hours ago.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-2">Recent Activity</h3>
              <SyncLogsTable logs={mockLogs.slice(0, 5)} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="products" className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold mb-2">Product Sync Status</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Manage which products are synced to your Facebook Shop. Products marked as synced are visible to customers on Facebook and Instagram.
            </p>
            <ProductSyncStatus products={mockProducts} />
          </div>
        </TabsContent>

        <TabsContent value="orders" className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold mb-2">Facebook Orders</h3>
            <p className="text-sm text-muted-foreground mb-4">
              View and manage orders placed through Facebook and Instagram shops.
            </p>
            <FacebookOrdersList orders={mockOrders} />
          </div>
        </TabsContent>

        <TabsContent value="messages" className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold mb-2">Customer Messages</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Respond to customer inquiries from Facebook Messenger.
            </p>
            <FacebookMessagesList messages={mockMessages} />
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
                  {mockIntegration.pageName}
                </p>
                <Button variant="outline" size="sm">
                  Change Page
                </Button>
              </div>

              <div className="border rounded-lg p-4">
                <h4 className="font-medium mb-2">Webhook Status</h4>
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-2 w-2 rounded-full bg-green-500" />
                  <p className="text-sm text-muted-foreground">Active and receiving events</p>
                </div>
                <Button variant="outline" size="sm">
                  Test Webhook
                </Button>
              </div>

              <div className="border border-destructive rounded-lg p-4">
                <h4 className="font-medium mb-2 text-destructive">Disconnect Facebook Shop</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  This will stop syncing products and orders. Your Facebook Shop will remain active but won&apos;t be managed from StormCom.
                </p>
                <Button variant="destructive" size="sm">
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
