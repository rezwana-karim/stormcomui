/**
 * Fulfillment Section Component
 * 
 * Displays fulfillment information and allows creating new fulfillments
 * Supports tracking numbers, carrier information, and status updates
 */

'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { Package, Truck, MapPin, Plus, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

// Types
interface Fulfillment {
  id: string;
  trackingNumber: string | null;
  trackingUrl: string | null;
  carrier: string | null;
  status: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  notes: string | null;
  createdAt: string;
}

interface FulfillmentSectionProps {
  orderId: string;
  storeId: string;
  fulfillments: Fulfillment[];
  onRefresh: () => void;
}

export function FulfillmentSection({
  orderId,
  storeId,
  fulfillments,
  onRefresh,
}: FulfillmentSectionProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    trackingNumber: '',
    trackingUrl: '',
    carrier: '',
    notes: '',
  });

  const handleCreateFulfillment = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/orders/${orderId}/fulfillments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          storeId,
          ...formData,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create fulfillment');
      }

      toast.success('Fulfillment created successfully');
      setIsCreateOpen(false);
      setFormData({
        trackingNumber: '',
        trackingUrl: '',
        carrier: '',
        notes: '',
      });
      onRefresh();
    } catch (error) {
      console.error('Error creating fulfillment:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create fulfillment');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      PENDING: 'secondary',
      PROCESSING: 'default',
      SHIPPED: 'default',
      IN_TRANSIT: 'default',
      OUT_FOR_DELIVERY: 'default',
      DELIVERED: 'outline',
      FAILED: 'destructive',
      RETURNED: 'destructive',
      CANCELLED: 'destructive',
    };

    return (
      <Badge variant={variants[status] || 'default'}>
        {status.replace(/_/g, ' ')}
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Fulfillments
            </CardTitle>
            <CardDescription>Track shipments and delivery status</CardDescription>
          </div>
          <Button onClick={() => setIsCreateOpen(true)} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Create Fulfillment
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {fulfillments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Package className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-sm text-muted-foreground">No fulfillments yet</p>
            <p className="text-xs text-muted-foreground">
              Create a fulfillment to track shipment information
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {fulfillments.map((fulfillment) => (
              <div
                key={fulfillment.id}
                className="rounded-lg border p-4 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {getStatusBadge(fulfillment.status)}
                      {fulfillment.carrier && (
                        <span className="text-sm text-muted-foreground">
                          via {fulfillment.carrier}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Created {format(new Date(fulfillment.createdAt), 'PPp')}
                    </p>
                  </div>
                </div>

                {fulfillment.trackingNumber && (
                  <div className="flex items-center gap-2 text-sm">
                    <Truck className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Tracking:</span>
                    {fulfillment.trackingUrl ? (
                      <a
                        href={fulfillment.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        {fulfillment.trackingNumber}
                      </a>
                    ) : (
                      <span className="font-mono">{fulfillment.trackingNumber}</span>
                    )}
                  </div>
                )}

                {fulfillment.shippedAt && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Package className="h-4 w-4" />
                    Shipped: {format(new Date(fulfillment.shippedAt), 'PP')}
                  </div>
                )}

                {fulfillment.deliveredAt && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    Delivered: {format(new Date(fulfillment.deliveredAt), 'PP')}
                  </div>
                )}

                {fulfillment.notes && (
                  <p className="text-sm text-muted-foreground">{fulfillment.notes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Create Fulfillment Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Fulfillment</DialogTitle>
            <DialogDescription>
              Add shipping and tracking information for this order
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="trackingNumber">Tracking Number</Label>
              <Input
                id="trackingNumber"
                placeholder="e.g., 1Z999AA10123456784"
                value={formData.trackingNumber}
                onChange={(e) =>
                  setFormData({ ...formData, trackingNumber: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="trackingUrl">Tracking URL</Label>
              <Input
                id="trackingUrl"
                type="url"
                placeholder="https://..."
                value={formData.trackingUrl}
                onChange={(e) =>
                  setFormData({ ...formData, trackingUrl: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="carrier">Carrier</Label>
              <Select
                value={formData.carrier}
                onValueChange={(value) =>
                  setFormData({ ...formData, carrier: value })
                }
              >
                <SelectTrigger id="carrier">
                  <SelectValue placeholder="Select carrier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pathao">Pathao</SelectItem>
                  <SelectItem value="Steadfast">Steadfast</SelectItem>
                  <SelectItem value="Sundarban">Sundarban</SelectItem>
                  <SelectItem value="RedX">RedX</SelectItem>
                  <SelectItem value="DHL">DHL</SelectItem>
                  <SelectItem value="FedEx">FedEx</SelectItem>
                  <SelectItem value="Manual">Manual / Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Additional notes..."
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCreateOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateFulfillment} disabled={isLoading}>
              {isLoading ? 'Creating...' : 'Create Fulfillment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
