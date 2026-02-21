/**
 * Facebook Integration Dashboard Component
 * 
 * Displays Facebook Shop integration status and controls.
 * Includes regional awareness for countries without Commerce support.
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RegionalStatus, RegionalStatusBadge } from './regional-status';
import { getRegionConfig, isCommerceEnabled } from '@/lib/integrations/facebook/region-config';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  ExternalLink, 
  RefreshCw,
  Facebook,
  ShoppingBag,
  MessageSquare,
  MessageCircle,
  Package,
  Activity,
  Heart,
  AlertTriangle,
  Truck,
  Download,
} from 'lucide-react';

/**
 * Health status from the status API
 */
interface HealthStatus {
  status: 'healthy' | 'warning' | 'error' | 'inactive';
  message: string;
  details: {
    tokenValid: boolean;
    tokenExpiresIn?: number;
    lastSyncAge?: number;
    errorCount: number;
    lastError?: string;
    webhooksActive: boolean;
    productCount: number;
    orderCount: number;
    messageCount: number;
  };
  recommendations: string[];
}

interface FacebookIntegration {
  id: string;
  storeId: string;
  pageId: string;
  pageName: string;
  pageCategory?: string | null;
  catalogId?: string | null;
  catalogName?: string | null;
  isActive: boolean;
  lastSyncAt?: Date | null;
  lastError?: string | null;
  errorCount: number;
  autoSyncEnabled: boolean;
  orderImportEnabled: boolean;
  inventorySyncEnabled: boolean;
  messengerEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  facebookProducts?: Array<{
    id: string;
    syncStatus: string;
    lastSyncAt?: Date | null;
  }>;
}

interface Props {
  integration: FacebookIntegration | null | undefined;
  /** Store's country code (ISO 3166-1 alpha-2) for regional availability */
  countryCode?: string;
}

export function FacebookDashboard({ integration, countryCode = 'BD' }: Props) {
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [creatingCatalog, setCreatingCatalog] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [syncingOrders, setSyncingOrders] = useState(false);
  const [pollingOrders, setPollingOrders] = useState(false);
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [commerceAttempted, setCommerceAttempted] = useState(false);

  // Regional configuration
  const regionConfig = getRegionConfig(countryCode);
  const commerceEnabled = isCommerceEnabled(countryCode);
  
  // Dialog states
  const [catalogDialogOpen, setCatalogDialogOpen] = useState(false);
  const [catalogName, setCatalogName] = useState('StormCom Products');
  const [disconnectDialogOpen, setDisconnectDialogOpen] = useState(false);
  const [keepDataOnDisconnect, setKeepDataOnDisconnect] = useState(true);

  // Fetch health status when integration exists
  const fetchHealthStatus = useCallback(async () => {
    if (!integration?.id) return;
    
    setHealthLoading(true);
    try {
      const response = await fetch('/api/integrations/facebook/status', {
        credentials: 'include',
      });
      const data = await response.json();
      
      if (data.health) {
        setHealthStatus(data.health);
      }
    } catch (error) {
      console.error('Failed to fetch health status:', error);
    } finally {
      setHealthLoading(false);
    }
  }, [integration?.id]);

  useEffect(() => {
    if (integration?.isActive) {
      fetchHealthStatus();
    }
  }, [integration?.isActive, fetchHealthStatus]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const response = await fetch('/api/integrations/facebook/oauth/connect', {
        credentials: 'include',
      });
      const data = await response.json();

      if (data.url) {
        // Redirect to Facebook OAuth
        window.location.href = data.url;
      } else {
        toast.error(data.error || 'Failed to start Facebook connection');
      }
    } catch (error) {
      console.error('Connect error:', error);
      toast.error('Failed to connect to Facebook');
    } finally {
      setConnecting(false);
    }
  };

  const handleCreateCatalogClick = () => {
    setCatalogDialogOpen(true);
  };

  const handleCreateCatalog = async () => {
    if (!catalogName.trim()) {
      toast.error('Please enter a catalog name');
      return;
    }

    setCreatingCatalog(true);
    try {
      const response = await fetch('/api/integrations/facebook/catalog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catalogName: catalogName.trim() }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Catalog created successfully!');
        setCatalogDialogOpen(false);
        window.location.reload();
      } else {
        toast.error(data.error || 'Failed to create catalog');
      }
    } catch (error) {
      console.error('Catalog creation error:', error);
      toast.error('Failed to create catalog');
    } finally {
      setCreatingCatalog(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const response = await fetch('/api/integrations/facebook/products/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ syncAll: true }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`Synced ${data.successCount} products successfully!`);
        if (data.errorCount > 0) {
          toast.warning(`${data.errorCount} products failed to sync`);
        }
        window.location.reload();
      } else {
        toast.error(data.error || 'Failed to sync products');
      }
    } catch (error) {
      console.error('Sync error:', error);
      toast.error('Failed to start product sync');
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnectClick = () => {
    setDisconnectDialogOpen(true);
  };

  const handleDisconnect = async () => {
    setDisconnecting(true);
    setDisconnectDialogOpen(false);
    
    try {
      const response = await fetch('/api/integrations/facebook/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keepData: keepDataOnDisconnect }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(data.message || 'Facebook disconnected successfully');
        window.location.reload();
      } else {
        toast.error(data.error || 'Failed to disconnect Facebook');
      }
    } catch (error) {
      console.error('Disconnect error:', error);
      toast.error('Failed to disconnect Facebook');
    } finally {
      setDisconnecting(false);
    }
  };

  const handleSyncOrders = async () => {
    setSyncingOrders(true);
    try {
      // Get pending Facebook orders and sync their status
      const response = await fetch('/api/integrations/facebook/orders/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ syncAll: true }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`Order status synced successfully!`);
      } else {
        toast.error(data.error || 'Failed to sync order status');
      }
    } catch (error) {
      console.error('Order sync error:', error);
      toast.error('Failed to sync orders');
    } finally {
      setSyncingOrders(false);
    }
  };

  const handlePollOrders = async () => {
    // Check regional availability before attempting
    if (!commerceEnabled) {
      setCommerceAttempted(true);
      toast.error(`Facebook Commerce is not available in ${regionConfig.countryName}`, {
        description: 'Order polling requires Facebook Shops which is not supported in your region. Use Meta Pixel and Conversions API instead.',
        duration: 10000,
      });
      return;
    }

    setPollingOrders(true);
    try {
      const response = await fetch('/api/integrations/facebook/orders/poll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();

      if (data.success) {
        const message = `Polling complete! Found ${data.ordersFound} orders, imported ${data.ordersImported}, skipped ${data.ordersSkipped}.`;
        toast.success(message);
        
        if (data.ordersImported > 0) {
          // Refresh page to show new orders
          setTimeout(() => window.location.reload(), 1500);
        }
      } else {
        // Check if this is a regional availability issue
        if (data.error?.includes('Commerce Manager not configured') || 
            data.error?.includes('not available in your region')) {
          setCommerceAttempted(true);
        }
        // Show detailed error with guidance
        const errorMsg = data.error || 'Failed to poll orders';
        toast.error(errorMsg, {
          description: data.guidance?.fix || undefined,
          duration: 8000, // Keep visible longer for reading
        });
      }
    } catch (error) {
      console.error('Order polling error:', error);
      toast.error('Network error while polling orders', {
        description: 'Please check your internet connection and try again.',
      });
    } finally {
      setPollingOrders(false);
    }
  };

  const getHealthStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600';
      case 'warning': return 'text-yellow-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getHealthStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'warning': return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case 'error': return <XCircle className="h-5 w-5 text-red-600" />;
      default: return <Activity className="h-5 w-5 text-gray-600" />;
    }
  };

  // Not connected state
  if (!integration) {
    return (
      <div className="space-y-6">
        {/* Regional Status for Not Connected */}
        {!commerceEnabled && (
          <RegionalStatus 
            countryCode={countryCode}
            expanded={true}
          />
        )}

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900">
                <Facebook className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle className="flex items-center gap-2">
                  Connect Facebook Integration
                  <RegionalStatusBadge countryCode={countryCode} />
                </CardTitle>
                <CardDescription>
                  {commerceEnabled 
                    ? 'Sync your products to Facebook and Instagram Shopping'
                    : 'Use Meta Pixel, Conversions API, and Messenger integration'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h3 className="font-semibold">
                {commerceEnabled ? 'What you can do:' : 'Available features in your region:'}
              </h3>
              <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
                <li>Sync products to Facebook catalog for Dynamic Ads</li>
                {commerceEnabled && (
                  <>
                    <li>Sell on Facebook Shops and Instagram Shopping</li>
                    <li>Import orders from Facebook directly to your store</li>
                  </>
                )}
                <li>Track conversions with Meta Pixel and Conversions API</li>
                <li>Manage Messenger conversations from your dashboard</li>
                <li>Real-time inventory synchronization</li>
              </ul>
            </div>

            {!commerceEnabled && (
              <Alert variant="default" className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                <AlertTitle className="text-orange-800 dark:text-orange-200">Regional Limitation</AlertTitle>
                <AlertDescription className="text-orange-700 dark:text-orange-300">
                  Facebook Shops and Instagram Shopping are not available in {regionConfig.countryName}.
                  You can still use Meta Pixel, Conversions API, Product Catalogs for Dynamic Ads, and Messenger.
                </AlertDescription>
              </Alert>
            )}

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Before you connect</AlertTitle>
              <AlertDescription>
                Make sure you have a Facebook Business Page. You&apos;ll need to authorize
                StormCom to access your page and create a product catalog.
              </AlertDescription>
            </Alert>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={handleConnect} 
              disabled={connecting}
              className="w-full sm:w-auto"
            >
              {connecting ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Facebook className="mr-2 h-4 w-4" />
                  Connect Facebook Page
                </>
              )}
            </Button>
          </CardFooter>
        </Card>

        {/* Features overview */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <ShoppingBag className="h-8 w-8 text-muted-foreground" />
              <CardTitle className="text-lg">Product Sync</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Automatically sync your products to Facebook catalog for Dynamic Ads and shopping features.
              </p>
            </CardContent>
          </Card>

          <Card className={!commerceEnabled ? 'opacity-60 border-dashed' : ''}>
            <CardHeader>
              <Package className="h-8 w-8 text-muted-foreground" />
              <CardTitle className="text-lg flex items-center gap-2">
                Order Import
                {!commerceEnabled && (
                  <Badge variant="secondary" className="text-xs">Not in Region</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {commerceEnabled 
                  ? 'Import orders from Facebook and Instagram directly to your dashboard.'
                  : 'Facebook Commerce orders not available in your region.'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <MessageSquare className="h-8 w-8 text-muted-foreground" />
              <CardTitle className="text-lg">Messenger</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Respond to customer messages from Facebook Messenger in your dashboard.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Connected state
  return (
    <div className="space-y-6">
      {/* Connection status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900">
                <Facebook className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle className="flex items-center gap-2">
                  {integration.pageName}
                  {integration.isActive ? (
                    <Badge variant="default" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Connected
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="gap-1">
                      <XCircle className="h-3 w-3" />
                      Inactive
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  Facebook Page • {integration.pageCategory || 'Business'}
                </CardDescription>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleDisconnectClick}
              disabled={disconnecting}
            >
              {disconnecting ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Disconnecting...
                </>
              ) : (
                'Disconnect'
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="text-sm font-medium">Page ID</div>
              <div className="text-sm text-muted-foreground">{integration.pageId}</div>
            </div>
            <div>
              <div className="text-sm font-medium">Catalog ID</div>
              <div className="text-sm text-muted-foreground">
                {integration.catalogId || (
                  <span className="text-orange-600">Not created yet</span>
                )}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium">Last Sync</div>
              <div className="text-sm text-muted-foreground">
                {integration.lastSyncAt
                  ? new Date(integration.lastSyncAt).toLocaleString()
                  : 'Never'}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium">Connected Since</div>
              <div className="text-sm text-muted-foreground">
                {new Date(integration.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          {integration.lastError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Last Error</AlertTitle>
              <AlertDescription>{integration.lastError}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Health Status Card */}
      {healthStatus && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5" />
                Integration Health
              </CardTitle>
              <div className="flex items-center gap-2">
                {getHealthStatusIcon(healthStatus.status)}
                <span className={`font-medium capitalize ${getHealthStatusColor(healthStatus.status)}`}>
                  {healthStatus.status}
                </span>
                <RegionalStatusBadge countryCode={countryCode} />
              </div>
            </div>
            <CardDescription>{healthStatus.message}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="text-center">
                <div className="text-2xl font-bold">{healthStatus.details.productCount}</div>
                <div className="text-xs text-muted-foreground">Products Synced</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{healthStatus.details.orderCount}</div>
                <div className="text-xs text-muted-foreground">Orders (30d)</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{healthStatus.details.messageCount}</div>
                <div className="text-xs text-muted-foreground">Conversations</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{healthStatus.details.errorCount}</div>
                <div className="text-xs text-muted-foreground">Errors</div>
              </div>
            </div>
            
            {healthStatus.details.lastSyncAge !== undefined && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span>Last sync</span>
                  <span className="text-muted-foreground">{healthStatus.details.lastSyncAge} minutes ago</span>
                </div>
                <Progress 
                  value={Math.max(0, 100 - (healthStatus.details.lastSyncAge / 60) * 100)} 
                  className="h-2"
                />
              </div>
            )}

            {healthStatus.recommendations.length > 0 && (
              <Alert variant={healthStatus.status === 'error' ? 'destructive' : 'default'}>
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Recommendations</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc list-inside space-y-1 mt-2">
                    {healthStatus.recommendations.map((rec, idx) => (
                      <li key={idx} className="text-sm">{rec}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchHealthStatus}
              disabled={healthLoading}
            >
              {healthLoading ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" />
              )}
              Refresh Status
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Regional Availability Status */}
      <RegionalStatus 
        countryCode={countryCode} 
        commerceAttempted={commerceAttempted}
        expanded={!commerceEnabled}
      />

      {/* Features status */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center justify-between">
              Auto Sync
              {integration.autoSyncEnabled ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-gray-400" />
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {integration.autoSyncEnabled ? 'Enabled' : 'Disabled'}
            </p>
          </CardContent>
        </Card>

        <Card className={!commerceEnabled ? 'opacity-60 border-dashed' : ''}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center justify-between">
              Order Import
              {!commerceEnabled ? (
                <Badge variant="secondary" className="text-xs">Not in Region</Badge>
              ) : integration.orderImportEnabled ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-gray-400" />
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {!commerceEnabled 
                ? 'Facebook Commerce not available in your region'
                : integration.orderImportEnabled ? 'Enabled' : 'Disabled'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center justify-between">
              Inventory Sync
              {integration.inventorySyncEnabled ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-gray-400" />
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {integration.inventorySyncEnabled ? 'Enabled' : 'Disabled'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center justify-between">
              Messenger
              {integration.messengerEnabled ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-gray-400" />
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {integration.messengerEnabled ? 'Enabled' : 'Disabled'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Actions</CardTitle>
          <CardDescription>
            Manage your Facebook Shop integration
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!integration.catalogId && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Create Product Catalog</div>
                  <div className="text-xs text-muted-foreground">
                    Create a catalog to start syncing products
                  </div>
                </div>
                <Button 
                  onClick={handleCreateCatalogClick} 
                  disabled={creatingCatalog} 
                  size="sm"
                  variant="default"
                >
                  {creatingCatalog ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="mr-2 h-4 w-4" />
                      Create Catalog
                    </>
                  )}
                </Button>
              </div>
              <Separator />
            </>
          )}
          
          {integration.catalogId && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Sync Products Now</div>
                  <div className="text-xs text-muted-foreground">
                    Manually trigger product synchronization
                  </div>
                </div>
                <Button onClick={handleSync} disabled={syncing} size="sm">
                  {syncing ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Syncing...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Sync Now
                    </>
                  )}
                </Button>
              </div>

              <Separator />

              <div className={`flex items-center justify-between ${!commerceEnabled ? 'opacity-60' : ''}`}>
                <div>
                  <div className="text-sm font-medium flex items-center gap-2">
                    Sync Order Status
                    {!commerceEnabled && (
                      <Badge variant="secondary" className="text-xs">Not Available</Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {commerceEnabled 
                      ? 'Update Facebook with latest order status (shipped, delivered)'
                      : 'Facebook Commerce orders not available in your region'}
                  </div>
                </div>
                <Button 
                  onClick={handleSyncOrders} 
                  disabled={syncingOrders || !commerceEnabled} 
                  size="sm" 
                  variant="outline"
                >
                  {syncingOrders ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Syncing...
                    </>
                  ) : (
                    <>
                      <Truck className="mr-2 h-4 w-4" />
                      Sync Orders
                    </>
                  )}
                </Button>
              </div>

              <Separator />

              <div className={`flex items-center justify-between ${!commerceEnabled ? 'opacity-60' : ''}`}>
                <div>
                  <div className="text-sm font-medium flex items-center gap-2">
                    Poll Orders Now
                    {!commerceEnabled && (
                      <Badge variant="secondary" className="text-xs">Not Available</Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {commerceEnabled 
                      ? 'Fetch new orders from Facebook Commerce'
                      : 'Facebook Commerce orders not available in your region'}
                  </div>
                </div>
                <Button 
                  onClick={handlePollOrders} 
                  disabled={pollingOrders || !commerceEnabled} 
                  size="sm"
                  variant={commerceEnabled ? 'default' : 'outline'}
                >
                  {pollingOrders ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Polling...
                    </>
                  ) : (
                    <>
                      <Download className="mr-2 h-4 w-4" />
                      Poll Orders
                    </>
                  )}
                </Button>
              </div>

              <Separator />
            </>
          )}

          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">View Facebook Page</div>
              <div className="text-xs text-muted-foreground">
                Open your Facebook Business Page
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              asChild
            >
              <a 
                href={`https://facebook.com/${integration.pageId}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                Open Page
              </a>
            </Button>
          </div>

          {integration.catalogId && (
            <>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">View Catalog</div>
                  <div className="text-xs text-muted-foreground">
                    Open your product catalog in Commerce Manager
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  asChild
                >
                  <a 
                    href={`https://business.facebook.com/commerce/catalogs/${integration.catalogId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Open Catalog
                  </a>
                </Button>
              </div>
            </>
          )}

          {integration.messengerEnabled && (
            <>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">View Messages</div>
                  <div className="text-xs text-muted-foreground">
                    Manage Facebook Messenger conversations
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  asChild
                >
                  <a href="/dashboard/integrations/facebook/messages">
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Open Messenger
                  </a>
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Recent sync activity */}
      {integration.facebookProducts && integration.facebookProducts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Sync Activity</CardTitle>
            <CardDescription>
              Latest product synchronization status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {integration.facebookProducts.map((product) => (
                <div key={product.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant={
                      product.syncStatus === 'synced' ? 'default' :
                      product.syncStatus === 'error' ? 'destructive' :
                      'secondary'
                    }>
                      {product.syncStatus}
                    </Badge>
                    <span className="text-muted-foreground">
                      {product.lastSyncAt 
                        ? new Date(product.lastSyncAt).toLocaleString()
                        : 'Never synced'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Catalog Dialog */}
      <Dialog open={catalogDialogOpen} onOpenChange={setCatalogDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Product Catalog</DialogTitle>
            <DialogDescription>
              Enter a name for your Facebook product catalog. This will be visible in Commerce Manager.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="catalog-name">Catalog Name</Label>
              <Input
                id="catalog-name"
                placeholder="StormCom Products"
                value={catalogName}
                onChange={(e) => setCatalogName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !creatingCatalog) {
                    handleCreateCatalog();
                  }
                }}
                disabled={creatingCatalog}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCatalogDialogOpen(false)}
              disabled={creatingCatalog}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateCatalog}
              disabled={creatingCatalog || !catalogName.trim()}
            >
              {creatingCatalog ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Catalog'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disconnect Alert Dialog */}
      <AlertDialog open={disconnectDialogOpen} onOpenChange={setDisconnectDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect Facebook?</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>This will stop syncing products and orders from Facebook.</p>
              <div className="flex items-start gap-2 pt-2">
                <input
                  type="checkbox"
                  id="keep-data"
                  checked={keepDataOnDisconnect}
                  onChange={(e) => setKeepDataOnDisconnect(e.target.checked)}
                  className="mt-1"
                />
                <label htmlFor="keep-data" className="text-sm cursor-pointer">
                  Keep sync data (products, orders, messages). Uncheck to delete everything.
                </label>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={disconnecting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="bg-destructive hover:bg-destructive/90"
            >
              {disconnecting ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Disconnecting...
                </>
              ) : (
                'Disconnect'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
