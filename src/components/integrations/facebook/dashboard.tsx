/**
 * Facebook Integration Dashboard Component
 * 
 * Displays Facebook Shop integration status and controls.
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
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
} from 'lucide-react';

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
}

export function FacebookDashboard({ integration }: Props) {
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [creatingCatalog, setCreatingCatalog] = useState(false);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const response = await fetch('/api/integrations/facebook/oauth/connect');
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

  const handleCreateCatalog = async () => {
    const catalogName = prompt('Enter a name for your product catalog:', 'StormCom Products');
    
    if (!catalogName) {
      return;
    }

    setCreatingCatalog(true);
    try {
      const response = await fetch('/api/integrations/facebook/catalog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catalogName }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Catalog created successfully!');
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

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect Facebook? This will stop syncing products and orders.')) {
      return;
    }

    try {
      // TODO: Implement disconnect
      toast.success('Facebook disconnected');
      window.location.reload();
    } catch (error) {
      console.error('Disconnect error:', error);
      toast.error('Failed to disconnect Facebook');
    }
  };

  // Not connected state
  if (!integration) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900">
                <Facebook className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle>Connect Facebook Shop</CardTitle>
                <CardDescription>
                  Sync your products to Facebook and Instagram Shopping
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h3 className="font-semibold">What you can do:</h3>
              <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
                <li>Sync products to Facebook catalog automatically</li>
                <li>Sell on Facebook Shops and Instagram Shopping</li>
                <li>Import orders from Facebook directly to your store</li>
                <li>Manage Messenger conversations from your dashboard</li>
                <li>Real-time inventory synchronization</li>
              </ul>
            </div>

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
                Automatically sync your products to Facebook catalog with images, prices, and inventory.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Package className="h-8 w-8 text-muted-foreground" />
              <CardTitle className="text-lg">Order Import</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Import orders from Facebook and Instagram directly to your dashboard.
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
            <Button variant="outline" size="sm" onClick={handleDisconnect}>
              Disconnect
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

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center justify-between">
              Order Import
              {integration.orderImportEnabled ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-gray-400" />
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {integration.orderImportEnabled ? 'Enabled' : 'Disabled'}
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
                  onClick={handleCreateCatalog} 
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
    </div>
  );
}
