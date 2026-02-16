/**
 * Facebook Order Import Component
 * 
 * Displays pending Facebook/Instagram orders and allows importing them
 * into the StormCom order management system.
 * Includes regional awareness for countries without Commerce support.
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { 
  Package, 
  RefreshCw, 
  Download, 
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Instagram,
  Facebook,
  ShoppingBag,
  Globe,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { getRegionConfig, isCommerceEnabled } from '@/lib/integrations/facebook/region-config';

interface FacebookOrder {
  id: string;
  facebookOrderId: string;
  facebookOrderNumber?: string | null;
  channel: string;
  orderStatus: string;
  paymentStatus?: string | null;
  orderData: string;
  importStatus: string;
  importError?: string | null;
  createdAt: Date;
}

interface FacebookIntegration {
  id: string;
  storeId: string;
  pageId: string;
  pageName: string;
  isActive: boolean;
  orderImportEnabled: boolean;
}

interface Props {
  integration: FacebookIntegration | null | undefined;
  pendingOrders: FacebookOrder[];
  /** Store's country code (ISO 3166-1 alpha-2) for regional availability */
  countryCode?: string;
}

export function FacebookOrderImport({ integration, pendingOrders, countryCode = 'BD' }: Props) {
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Regional configuration
  const regionConfig = getRegionConfig(countryCode);
  const commerceEnabled = isCommerceEnabled(countryCode);

  // Show regional limitation if commerce is not available
  if (!commerceEnabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Order Import
            <Badge variant="secondary" className="gap-1">
              <Globe className="h-3 w-3" />
              {regionConfig.countryName}
            </Badge>
          </CardTitle>
          <CardDescription>
            Facebook Commerce orders are not available in your region.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="default" className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertTitle className="text-orange-800 dark:text-orange-200">Regional Limitation</AlertTitle>
            <AlertDescription className="text-orange-700 dark:text-orange-300">
              <p className="mb-3">
                Facebook Shops and Commerce Manager orders are not available in {regionConfig.countryName}.
                This is a Meta platform restriction, not a StormCom limitation.
              </p>
              <div className="space-y-2 text-sm">
                <p><strong>Available alternatives:</strong></p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Use Meta Pixel to track customer behavior</li>
                  <li>Use Conversions API to track purchases from your own checkout</li>
                  <li>Use Messenger integration for customer support</li>
                  <li>Use Product Catalogs for Dynamic Ads campaigns</li>
                </ul>
              </div>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (!integration) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Order Import</CardTitle>
          <CardDescription>
            Connect Facebook to import orders from Facebook and Instagram Shopping.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">
              Facebook integration required to import orders.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const response = await fetch('/api/integrations/facebook/orders/fetch', {
        method: 'POST',
      });
      const data = await response.json();

      if (data.success) {
        toast.success(`Found ${data.newOrders || 0} new orders`);
        window.location.reload();
      } else {
        toast.error(data.error || 'Failed to fetch orders');
      }
    } catch (error) {
      console.error('Refresh error:', error);
      toast.error('Failed to fetch orders from Facebook');
    } finally {
      setRefreshing(false);
    }
  };

  const handleImportSelected = async () => {
    if (selectedOrders.size === 0) {
      toast.error('Select at least one order to import');
      return;
    }

    setImporting(true);
    try {
      const response = await fetch('/api/integrations/facebook/orders/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds: Array.from(selectedOrders) }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`Imported ${data.imported} orders successfully`);
        if (data.failed > 0) {
          toast.warning(`${data.failed} orders failed to import`);
        }
        setSelectedOrders(new Set());
        window.location.reload();
      } else {
        toast.error(data.error || 'Failed to import orders');
      }
    } catch (error) {
      console.error('Import error:', error);
      toast.error('Failed to import orders');
    } finally {
      setImporting(false);
    }
  };

  const handleImportAll = async () => {
    if (pendingOrders.length === 0) {
      toast.error('No orders to import');
      return;
    }

    if (!confirm(`Import all ${pendingOrders.length} pending orders?`)) {
      return;
    }

    setImporting(true);
    try {
      const response = await fetch('/api/integrations/facebook/orders/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ importAll: true }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`Imported ${data.imported} orders successfully`);
        window.location.reload();
      } else {
        toast.error(data.error || 'Failed to import orders');
      }
    } catch (error) {
      console.error('Import error:', error);
      toast.error('Failed to import orders');
    } finally {
      setImporting(false);
    }
  };

  const toggleOrder = (orderId: string) => {
    const newSelected = new Set(selectedOrders);
    if (newSelected.has(orderId)) {
      newSelected.delete(orderId);
    } else {
      newSelected.add(orderId);
    }
    setSelectedOrders(newSelected);
  };

  const toggleAll = () => {
    if (selectedOrders.size === pendingOrders.length) {
      setSelectedOrders(new Set());
    } else {
      setSelectedOrders(new Set(pendingOrders.map(o => o.id)));
    }
  };

  const getChannelIcon = (channel: string) => {
    switch (channel.toLowerCase()) {
      case 'instagram':
        return <Instagram className="h-4 w-4" />;
      case 'facebook':
        return <Facebook className="h-4 w-4" />;
      default:
        return <ShoppingBag className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return <Badge variant="outline" className="gap-1"><Clock className="h-3 w-3" /> Pending</Badge>;
      case 'error':
        return <Badge variant="destructive" className="gap-1"><AlertCircle className="h-3 w-3" /> Error</Badge>;
      case 'imported':
        return <Badge variant="default" className="gap-1"><CheckCircle2 className="h-3 w-3" /> Imported</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const parseOrderData = (orderData: string) => {
    try {
      return JSON.parse(orderData);
    } catch {
      return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Order Import
              </CardTitle>
              <CardDescription>
                Import orders from Facebook and Instagram Shopping into your store.
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                {refreshing ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span className="ml-2 hidden sm:inline">Fetch Orders</span>
              </Button>
              {pendingOrders.length > 0 && (
                <Button
                  size="sm"
                  onClick={handleImportAll}
                  disabled={importing}
                >
                  {importing ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span className="ml-2">Import All</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Status Alert */}
      {!integration.orderImportEnabled && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Order Import Disabled</AlertTitle>
          <AlertDescription>
            Order import is currently disabled for this integration. Enable it in the Overview tab.
          </AlertDescription>
        </Alert>
      )}

      {/* Pending Orders */}
      {pendingOrders.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
              <h3 className="mt-4 text-lg font-semibold">All Caught Up!</h3>
              <p className="text-muted-foreground">
                No pending orders to import. Click &quot;Fetch Orders&quot; to check for new orders.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                Pending Orders ({pendingOrders.length})
              </CardTitle>
              {selectedOrders.size > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={handleImportSelected}
                  disabled={importing}
                >
                  {importing ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  Import Selected ({selectedOrders.size})
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-3">
                {/* Select All */}
                <div className="flex items-center space-x-2 pb-2 border-b">
                  <Checkbox
                    id="select-all"
                    checked={selectedOrders.size === pendingOrders.length}
                    onCheckedChange={toggleAll}
                  />
                  <label htmlFor="select-all" className="text-sm font-medium cursor-pointer">
                    Select All
                  </label>
                </div>

                {/* Order List */}
                {pendingOrders.map((order) => {
                  const orderDetails = parseOrderData(order.orderData);
                  const buyerName = orderDetails?.buyer_details?.name || 'Unknown Customer';
                  const totalAmount = orderDetails?.estimated_payment_details?.total_amount;

                  return (
                    <div
                      key={order.id}
                      className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                        selectedOrders.has(order.id) 
                          ? 'border-primary bg-primary/5' 
                          : 'hover:bg-muted/50'
                      }`}
                    >
                      <Checkbox
                        checked={selectedOrders.has(order.id)}
                        onCheckedChange={() => toggleOrder(order.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">
                            #{order.facebookOrderNumber || order.facebookOrderId.slice(-8)}
                          </span>
                          <span className="flex items-center gap-1 text-sm text-muted-foreground">
                            {getChannelIcon(order.channel)}
                            {order.channel}
                          </span>
                          {getStatusBadge(order.importStatus)}
                        </div>
                        <div className="mt-1 text-sm text-muted-foreground">
                          <span>{buyerName}</span>
                          {totalAmount && (
                            <>
                              <span className="mx-2">•</span>
                              <span className="font-medium text-foreground">
                                {totalAmount.currency} {totalAmount.amount}
                              </span>
                            </>
                          )}
                          <span className="mx-2">•</span>
                          <span>
                            {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                        {order.importError && (
                          <p className="mt-1 text-xs text-destructive">
                            Error: {order.importError}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
