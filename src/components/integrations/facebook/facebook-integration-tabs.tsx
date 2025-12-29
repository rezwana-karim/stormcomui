"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertCircle, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductSyncStatus } from "@/components/integrations/facebook/product-sync-status";
import { FacebookOrdersList } from "@/components/integrations/facebook/facebook-orders-list";
import { FacebookMessagesList } from "@/components/integrations/facebook/facebook-messages-list";
import { SyncLogsTable } from "@/components/integrations/facebook/sync-logs-table";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface IntegrationData {
  id: string;
  pageName: string;
  pageId: string;
  catalogId: string | null;
  catalogName: string | null;
  isActive: boolean;
  lastSyncAt: Date | null;
  createdAt: Date;
  status: 'active' | 'inactive' | 'error';
}

interface ProductData {
  id: string;
  productId: string;
  facebookProductId?: string;
  name: string;
  sku: string;
  thumbnail?: string;
  price: number;
  facebookSyncStatus: 'synced' | 'pending' | 'failed' | 'not_synced';
  lastSyncedAt?: string;
}

interface OrderData {
  id: string;
  facebookOrderId: string;
  customerName: string;
  totalAmount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled' | 'refunded';
  createdAt: string;
}

interface MessageData {
  id: string;
  facebookUserId: string;
  customerName?: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  hasReplied: boolean;
}

interface LogData {
  id: string;
  operation: 'CREATE_PRODUCT' | 'UPDATE_PRODUCT' | 'DELETE_PRODUCT' | 'SYNC_ORDER' | 'SYNC_MESSAGE' | 'WEBHOOK';
  entityType: string;
  entityId: string | null;
  entityName: string;
  externalId: string | null;
  status: 'success' | 'failed';
  error?: string;
  createdAt: string;
}

interface FacebookIntegrationTabsProps {
  integration: IntegrationData;
  products: ProductData[];
  orders: OrderData[];
  messages: MessageData[];
  logs: LogData[];
}

export function FacebookIntegrationTabs({
  integration,
  products,
  orders,
  messages,
  logs,
}: FacebookIntegrationTabsProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleDisconnect = async () => {
    setIsDisconnecting(true);
    try {
      const response = await fetch('/api/facebook/disconnect', {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to disconnect');
      }

      toast.success('Facebook Shop disconnected successfully');
      router.push('/dashboard/integrations');
      router.refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to disconnect';
      toast.error(message);
      console.error('Disconnect error:', error);
    } finally {
      setIsDisconnecting(false);
    }
  };

  const handleTestWebhook = async () => {
    setIsTestingWebhook(true);
    try {
      const response = await fetch('/api/facebook/webhook/test', {
        method: 'POST',
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Webhook test failed');
      }

      toast.success('Webhook is working correctly');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Webhook test failed';
      toast.error(message);
      console.error('Webhook test error:', error);
    } finally {
      setIsTestingWebhook(false);
    }
  };

  // Show skeleton during SSR/hydration to prevent ID mismatch
  if (!isMounted) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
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
            {integration.lastSyncAt && ` Last sync was ${new Date(integration.lastSyncAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}.`}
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
              <p className="text-xs text-muted-foreground mb-2">
                Page ID: {integration.pageId}
              </p>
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
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleTestWebhook}
                disabled={isTestingWebhook}
              >
                {isTestingWebhook ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Testing...
                  </>
                ) : (
                  'Test Webhook'
                )}
              </Button>
            </div>

            <div className="border border-destructive rounded-lg p-4">
              <h4 className="font-medium mb-2 text-destructive">Disconnect Facebook Shop</h4>
              <p className="text-sm text-muted-foreground mb-4">
                This will stop syncing products and orders. Your Facebook Shop will remain active but won&apos;t be managed from StormCom.
              </p>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" disabled={isDisconnecting}>
                    {isDisconnecting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Disconnecting...
                      </>
                    ) : (
                      'Disconnect Integration'
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Disconnect Facebook Shop?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will disconnect your Facebook Shop integration. Products will no longer sync, 
                      and you won&apos;t receive order or message notifications. This action can be undone 
                      by reconnecting your Facebook account.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDisconnect}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Disconnect
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
