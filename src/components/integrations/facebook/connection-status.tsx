/**
 * Facebook Connection Status Component
 * 
 * Displays Facebook integration status, page info, and quick actions.
 * 
 * @module components/integrations/facebook/connection-status
 */

'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Settings, FileText, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';

interface FacebookIntegration {
  id: string;
  pageName: string;
  pageId: string;
  status: 'active' | 'inactive' | 'error';
  lastSyncedAt?: string;
  syncStats?: {
    products: number;
    orders: number;
    messages: number;
  };
}

interface ConnectionStatusProps {
  integration: FacebookIntegration | null;
  onRefresh?: () => void;
}

export function ConnectionStatus({ integration, onRefresh }: ConnectionStatusProps) {
  const [syncing, setSyncing] = useState(false);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const response = await fetch('/api/facebook/sync', {
        method: 'POST',
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Sync failed');
      }

      toast.success('Sync started successfully');
      onRefresh?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to start sync';
      toast.error(message);
      console.error('Sync error:', error);
    } finally {
      setSyncing(false);
    }
  };

  const formatLastSync = (dateString?: string) => {
    if (!dateString) return 'Never';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  if (!integration) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Facebook Shop</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              No Facebook integration connected
            </p>
            <Button onClick={() => window.location.href = '/dashboard/integrations'}>
              Connect Facebook Shop
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="text-3xl">📘</div>
            <div>
              <CardTitle className="text-xl">{integration.pageName}</CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge 
                  variant={integration.status === 'active' ? 'default' : 'destructive'}
                  className="gap-1"
                >
                  {integration.status === 'active' ? (
                    <CheckCircle className="h-3 w-3" />
                  ) : (
                    <AlertCircle className="h-3 w-3" />
                  )}
                  {integration.status === 'active' ? 'Connected' : 'Disconnected'}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-muted rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Products Synced</p>
            <p className="text-2xl font-bold">{integration.syncStats?.products || 0}</p>
          </div>
          <div className="bg-muted rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Total Orders</p>
            <p className="text-2xl font-bold">{integration.syncStats?.orders || 0}</p>
          </div>
          <div className="bg-muted rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Messages</p>
            <p className="text-2xl font-bold">{integration.syncStats?.messages || 0}</p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t">
          <div>
            <p className="text-sm text-muted-foreground">
              Last synced: <span className="font-medium">{formatLastSync(integration.lastSyncedAt)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button 
            size="sm" 
            onClick={handleSyncNow}
            disabled={syncing}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Now'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="gap-2"
            onClick={() => window.open(`https://www.facebook.com/${integration.pageId}/shop`, '_blank', 'noopener,noreferrer')}
          >
            <ExternalLink className="h-4 w-4" />
            Preview Shop
          </Button>
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => window.location.href = '/dashboard/integrations/facebook/logs'}
            className="gap-2"
          >
            <FileText className="h-4 w-4" />
            View Logs
          </Button>
          <Button 
            size="sm" 
            variant="outline"
            className="gap-2"
          >
            <Settings className="h-4 w-4" />
            Settings
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
