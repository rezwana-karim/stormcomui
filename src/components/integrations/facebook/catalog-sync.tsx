/**
 * Facebook Catalog Sync Component
 * 
 * Displays catalog sync status, progress, and controls for
 * managing product synchronization with Facebook.
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { 
  ShoppingBag, 
  RefreshCw, 
  AlertCircle,
  CheckCircle2,
  Clock,
  Package,
  ArrowUpCircle,
  XCircle,
  Play,
  Pause,
  Settings,
  ExternalLink,
} from 'lucide-react';

interface SyncStats {
  total: number;
  synced: number;
  pending: number;
  errors: number;
}

interface FacebookIntegration {
  id: string;
  storeId: string;
  pageId: string;
  pageName: string;
  catalogId?: string | null;
  catalogName?: string | null;
  isActive: boolean;
  autoSyncEnabled: boolean;
  inventorySyncEnabled: boolean;
  lastSyncAt?: Date | null;
  lastError?: string | null;
  syncInterval: number;
}

interface Props {
  integration: FacebookIntegration | null | undefined;
  syncStats: SyncStats;
}

export function FacebookCatalogSync({ integration, syncStats }: Props) {
  const [syncing, setSyncing] = useState(false);
  const [creatingCatalog, setCreatingCatalog] = useState(false);
  const [updatingSettings, setUpdatingSettings] = useState(false);

  if (!integration) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Catalog Sync</CardTitle>
          <CardDescription>
            Connect Facebook to sync your products to the catalog.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">
              Facebook integration required to sync products.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const handleCreateCatalog = async () => {
    const catalogName = prompt('Enter a name for your product catalog:', `${integration.pageName} Products`);
    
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

  const handleSync = async (syncAll: boolean = false) => {
    setSyncing(true);
    try {
      const response = await fetch('/api/integrations/facebook/products/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ syncAll }),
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

  const handleToggleSetting = async (setting: string, value: boolean) => {
    setUpdatingSettings(true);
    try {
      const response = await fetch('/api/integrations/facebook/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [setting]: value }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Settings updated');
        window.location.reload();
      } else {
        toast.error(data.error || 'Failed to update settings');
      }
    } catch (error) {
      console.error('Settings error:', error);
      toast.error('Failed to update settings');
    } finally {
      setUpdatingSettings(false);
    }
  };

  const syncProgress = syncStats.total > 0 
    ? Math.round((syncStats.synced / syncStats.total) * 100) 
    : 0;

  return (
    <div className="space-y-6">
      {/* Catalog Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5" />
                Product Catalog
              </CardTitle>
              <CardDescription>
                {integration.catalogId 
                  ? `${integration.catalogName || 'Catalog'} • ID: ${integration.catalogId}`
                  : 'Create a catalog to start syncing products'}
              </CardDescription>
            </div>
            {integration.catalogId ? (
              <a
                href={`https://business.facebook.com/commerce/catalogs/${integration.catalogId}/products`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
              >
                View in Commerce Manager
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          {!integration.catalogId ? (
            <div className="text-center py-6">
              <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No Catalog Yet</h3>
              <p className="text-muted-foreground mb-4">
                Create a product catalog to start selling on Facebook and Instagram.
              </p>
              <Button onClick={handleCreateCatalog} disabled={creatingCatalog}>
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
          ) : (
            <div className="space-y-6">
              {/* Sync Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">Sync Progress</span>
                  <span className="text-muted-foreground">
                    {syncStats.synced} / {syncStats.total} products
                  </span>
                </div>
                <Progress value={syncProgress} className="h-2" />
              </div>

              {/* Sync Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <Package className="mx-auto h-5 w-5 text-muted-foreground mb-1" />
                  <div className="text-2xl font-bold">{syncStats.total}</div>
                  <div className="text-xs text-muted-foreground">Total Products</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-green-50 dark:bg-green-950">
                  <CheckCircle2 className="mx-auto h-5 w-5 text-green-600 mb-1" />
                  <div className="text-2xl font-bold text-green-600">{syncStats.synced}</div>
                  <div className="text-xs text-muted-foreground">Synced</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-orange-50 dark:bg-orange-950">
                  <Clock className="mx-auto h-5 w-5 text-orange-600 mb-1" />
                  <div className="text-2xl font-bold text-orange-600">{syncStats.pending}</div>
                  <div className="text-xs text-muted-foreground">Pending</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-red-50 dark:bg-red-950">
                  <XCircle className="mx-auto h-5 w-5 text-red-600 mb-1" />
                  <div className="text-2xl font-bold text-red-600">{syncStats.errors}</div>
                  <div className="text-xs text-muted-foreground">Errors</div>
                </div>
              </div>

              {/* Last Sync Info */}
              {integration.lastSyncAt && (
                <div className="flex items-center justify-between text-sm border-t pt-4">
                  <span className="text-muted-foreground">Last Sync</span>
                  <span>{new Date(integration.lastSyncAt).toLocaleString()}</span>
                </div>
              )}

              {/* Error Alert */}
              {integration.lastError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Sync Error</AlertTitle>
                  <AlertDescription>{integration.lastError}</AlertDescription>
                </Alert>
              )}

              {/* Sync Actions */}
              <div className="flex gap-2 flex-wrap">
                <Button onClick={() => handleSync(false)} disabled={syncing}>
                  {syncing ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Syncing...
                    </>
                  ) : (
                    <>
                      <ArrowUpCircle className="mr-2 h-4 w-4" />
                      Sync Changed
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={() => handleSync(true)} disabled={syncing}>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Sync All Products
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sync Settings */}
      {integration.catalogId && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Sync Settings
            </CardTitle>
            <CardDescription>
              Configure how and when products are synchronized.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Auto Sync */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="auto-sync" className="text-base font-medium">
                  Automatic Sync
                </Label>
                <p className="text-sm text-muted-foreground">
                  Automatically sync product changes to Facebook every {integration.syncInterval} minutes.
                </p>
              </div>
              <Switch
                id="auto-sync"
                checked={integration.autoSyncEnabled}
                onCheckedChange={(checked) => handleToggleSetting('autoSyncEnabled', checked)}
                disabled={updatingSettings}
              />
            </div>

            <Separator />

            {/* Inventory Sync */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="inventory-sync" className="text-base font-medium">
                  Real-time Inventory Sync
                </Label>
                <p className="text-sm text-muted-foreground">
                  Keep inventory levels in sync with Facebook in real-time.
                </p>
              </div>
              <Switch
                id="inventory-sync"
                checked={integration.inventorySyncEnabled}
                onCheckedChange={(checked) => handleToggleSetting('inventorySyncEnabled', checked)}
                disabled={updatingSettings}
              />
            </div>

            <Separator />

            {/* Sync Interval Info */}
            <div className="rounded-lg bg-muted/50 p-4">
              <h4 className="font-medium mb-2">Sync Schedule</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3 w-3 text-green-600" />
                  Product changes: Every {integration.syncInterval} minutes
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3 w-3 text-green-600" />
                  Inventory updates: Real-time (when enabled)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3 w-3 text-green-600" />
                  Full catalog sync: Daily at 2:00 AM
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
