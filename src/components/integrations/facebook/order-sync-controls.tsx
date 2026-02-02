/**
 * Facebook Order Sync Controls
 * 
 * Provides UI controls for syncing order updates to Facebook:
 * - Sync status badge with last sync timestamp
 * - Dropdown menu with sync options based on order status
 * - Loading states and error handling
 * - Toast notifications for success/error
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  ChevronDown,
  RefreshCw,
  Package,
  XCircle,
  DollarSign,
} from 'lucide-react';
import { toast } from 'sonner';
import { OrderStatus } from '@prisma/client';

interface FacebookOrder {
  id: string;
  facebookOrderId: string;
}

interface OrderSyncControlsProps {
  orderId: string;
  orderStatus: OrderStatus;
  facebookOrder: FacebookOrder | null;
  onSyncComplete?: () => void;
}

type SyncType = 'status' | 'shipment' | 'cancellation' | 'refund';

export function OrderSyncControls({
  orderId,
  orderStatus,
  facebookOrder,
  onSyncComplete,
}: OrderSyncControlsProps) {
  const [syncing, setSyncing] = useState(false);

  // If no Facebook order, don't show controls
  if (!facebookOrder) {
    return null;
  }

  // Handle sync operation
  const handleSync = async (type: SyncType) => {
    setSyncing(true);

    try {
      let endpoint = '';
      let successMessage = '';

      switch (type) {
        case 'status':
          endpoint = `/api/integrations/facebook/orders/${orderId}/sync-status`;
          successMessage = 'Order status synced to Facebook';
          break;
        case 'shipment':
          endpoint = `/api/integrations/facebook/orders/${orderId}/sync-shipment`;
          successMessage = 'Shipment info synced to Facebook';
          break;
        case 'cancellation':
          endpoint = `/api/integrations/facebook/orders/${orderId}/sync-cancellation`;
          successMessage = 'Cancellation synced to Facebook';
          break;
        case 'refund':
          endpoint = `/api/integrations/facebook/orders/${orderId}/sync-refund`;
          successMessage = 'Refund synced to Facebook';
          break;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to sync to Facebook');
      }

      toast.success(successMessage);
      
      // Refresh parent component
      if (onSyncComplete) {
        onSyncComplete();
      }
    } catch (error) {
      console.error('Sync error:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to sync to Facebook'
      );
    } finally {
      setSyncing(false);
    }
  };

  // Determine available sync options based on order status
  const canSyncShipment = orderStatus === 'SHIPPED';
  const canSyncCancellation = orderStatus === 'CANCELED';
  const canSyncRefund = orderStatus === 'REFUNDED';

  return (
    <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="outline" 
            size="sm"
            disabled={syncing}
            className="gap-1"
          >
            {syncing ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Syncing...
              </>
            ) : (
              <>
                Sync to Facebook
                <ChevronDown className="h-4 w-4" />
              </>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => handleSync('status')}
            disabled={syncing}
            className="cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Sync Status
          </DropdownMenuItem>
          
          {canSyncShipment && (
            <DropdownMenuItem
              onClick={() => handleSync('shipment')}
              disabled={syncing}
              className="cursor-pointer"
            >
              <Package className="h-4 w-4 mr-2" />
              Sync Shipment
            </DropdownMenuItem>
          )}
          
          {canSyncCancellation && (
            <DropdownMenuItem
              onClick={() => handleSync('cancellation')}
              disabled={syncing}
              className="cursor-pointer"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Sync Cancellation
            </DropdownMenuItem>
          )}
          
          {canSyncRefund && (
            <DropdownMenuItem
              onClick={() => handleSync('refund')}
              disabled={syncing}
              className="cursor-pointer"
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Sync Refund
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
  );
}
