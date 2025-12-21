'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  IconTruck,
  IconPackage,
  IconMapPin,
  IconCheck,
  IconX,
  IconLoader2,
  IconRefresh,
  IconExternalLink,
  IconPrinter,
  IconAlertCircle,
  IconClock,
  IconCurrencyTaka,
} from '@tabler/icons-react';
import { toast } from 'sonner';
import { PathaoAddressSelector } from './pathao-address-selector';

// ============================================================================
// TYPES
// ============================================================================

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  shippingAddress: string | { address?: string; address2?: string; city?: string; postalCode?: string; phone?: string; firstName?: string; lastName?: string } | null;
  shippingCity?: string | null;
  shippingPostalCode?: string | null;
  shippingPhone?: string | null;
  customer?: {
    name?: string;
    firstName?: string;
    lastName?: string;
    email: string;
    phone?: string | null;
  } | null;
  items?: Array<{
    id: string;
    productName: string;
    quantity: number;
    price: number;
    weight?: number;
  }>;
  // Pathao fields
  pathaoConsignmentId?: string | null;
  pathaoTrackingCode?: string | null;
  pathaoStatus?: string | null;
  pathaoCityId?: number | null;
  pathaoZoneId?: number | null;
  pathaoAreaId?: number | null;
}

// Helper functions to extract data from Order
function getShippingAddressString(order: Order): string {
  if (!order.shippingAddress) return 'N/A';
  if (typeof order.shippingAddress === 'string') return order.shippingAddress;
  const addr = order.shippingAddress;
  const parts = [addr.address, addr.address2, addr.city, addr.postalCode].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'N/A';
}

function getRecipientName(order: Order): string {
  if (order.customer?.name) return order.customer.name;
  if (order.customer?.firstName || order.customer?.lastName) {
    return [order.customer.firstName, order.customer.lastName].filter(Boolean).join(' ');
  }
  if (typeof order.shippingAddress === 'object' && order.shippingAddress) {
    const addr = order.shippingAddress;
    if (addr.firstName || addr.lastName) {
      return [addr.firstName, addr.lastName].filter(Boolean).join(' ');
    }
  }
  return 'N/A';
}

function getRecipientPhone(order: Order): string {
  if (order.shippingPhone) return order.shippingPhone;
  if (typeof order.shippingAddress === 'object' && order.shippingAddress?.phone) {
    return order.shippingAddress.phone;
  }
  if (order.customer?.phone) return order.customer.phone;
  return 'N/A';
}

interface TrackingInfo {
  consignment_id: string;
  order_id: string;
  merchant_order_id: string;
  recipient_name: string;
  recipient_address: string;
  recipient_city: string;
  recipient_zone: string;
  recipient_area: string;
  delivery_status: string;
  delivery_status_text: string;
  item_weight: number;
  cod_amount: number;
  invoice: string;
  special_instruction: string;
  created_at: string;
  updated_at: string;
  tracking_events?: Array<{
    timestamp: string;
    status: string;
    description: string;
    location?: string;
  }>;
}

interface PathaoShipmentPanelProps {
  order: Order;
  organizationId: string;
  onShipmentCreated?: (trackingCode: string) => void;
  onStatusUpdated?: (status: string) => void;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getStatusColor(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const statusLower = status?.toLowerCase() || '';
  if (statusLower.includes('delivered')) return 'default';
  if (statusLower.includes('return') || statusLower.includes('cancel')) return 'destructive';
  if (statusLower.includes('transit') || statusLower.includes('pickup')) return 'secondary';
  return 'outline';
}

function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString('en-BD', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

// ============================================================================
// COMPONENT
// ============================================================================

export function PathaoShipmentPanel({
  order,
  organizationId,
  onShipmentCreated,
  onStatusUpdated,
}: PathaoShipmentPanelProps) {
  const [loading, setLoading] = useState(false);
  const [tracking, setTracking] = useState<TrackingInfo | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  
  // Form state for creating shipment
  const [selectedCityId, setSelectedCityId] = useState<number | null>(order.pathaoCityId || null);
  const [selectedZoneId, setSelectedZoneId] = useState<number | null>(order.pathaoZoneId || null);
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(order.pathaoAreaId || null);
  const [priceInfo, setPriceInfo] = useState<{ price: number; discount: number; promo_discount: number } | null>(null);
  const [calculatingPrice, setCalculatingPrice] = useState(false);

  const hasShipment = !!order.pathaoConsignmentId;

  // Fetch tracking info if shipment exists
  useEffect(() => {
    if (hasShipment && order.pathaoConsignmentId) {
      fetchTrackingInfo();
    }
  }, [order.pathaoConsignmentId]);

  const fetchTrackingInfo = async () => {
    if (!order.pathaoConsignmentId) return;

    setTrackingLoading(true);
    try {
      const res = await fetch(`/api/shipping/pathao/track?consignmentId=${order.pathaoConsignmentId}&organizationId=${organizationId}`);
      if (res.ok) {
        const data = await res.json();
        setTracking(data.tracking);
        if (data.tracking?.delivery_status && onStatusUpdated) {
          onStatusUpdated(data.tracking.delivery_status);
        }
      } else {
        console.error('Failed to fetch tracking info');
      }
    } catch (error) {
      console.error('Error fetching tracking:', error);
    } finally {
      setTrackingLoading(false);
    }
  };

  const calculatePrice = async () => {
    if (!selectedCityId || !selectedZoneId) {
      toast.error('Please select city and zone first');
      return;
    }

    setCalculatingPrice(true);
    try {
      // Calculate total weight from items
      const totalWeight = order.items?.reduce((sum, item) => sum + (item.weight || 0.5) * item.quantity, 0) || 0.5;

      const res = await fetch('/api/shipping/pathao/price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId,
          recipientCityId: selectedCityId,
          recipientZoneId: selectedZoneId,
          itemWeight: totalWeight,
          deliveryType: 48, // Normal delivery
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setPriceInfo(data);
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to calculate price');
      }
    } catch (error) {
      toast.error('Failed to calculate shipping price');
    } finally {
      setCalculatingPrice(false);
    }
  };

  const createShipment = async () => {
    if (!selectedCityId || !selectedZoneId) {
      toast.error('Please select delivery location');
      return;
    }

    setCreating(true);
    try {
      const totalWeight = order.items?.reduce((sum, item) => sum + (item.weight || 0.5) * item.quantity, 0) || 0.5;
      const itemDescription = order.items?.map(item => `${item.productName} x${item.quantity}`).join(', ') || 'Order items';

      const res = await fetch('/api/shipping/pathao/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId,
          orderId: order.id,
          recipientName: order.customer?.name || 'Customer',
          recipientPhone: order.shippingPhone || order.customer?.phone || '',
          recipientAddress: order.shippingAddress || '',
          recipientCityId: selectedCityId,
          recipientZoneId: selectedZoneId,
          recipientAreaId: selectedAreaId || undefined,
          deliveryType: 48, // Normal delivery
          itemType: 2, // Parcel
          itemWeight: totalWeight,
          itemQuantity: order.items?.reduce((sum, item) => sum + item.quantity, 0) || 1,
          itemDescription,
          amountToCollect: order.totalAmount, // COD amount
          specialInstruction: `Order #${order.orderNumber}`,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Shipment created! Tracking: ${data.tracking_code}`);
        setCreateDialogOpen(false);
        onShipmentCreated?.(data.tracking_code);
        // Refresh to show new shipment
        window.location.reload();
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to create shipment');
      }
    } catch (error) {
      toast.error('Failed to create shipment');
    } finally {
      setCreating(false);
    }
  };

  const openTrackingPage = () => {
    if (order.pathaoTrackingCode) {
      window.open(`https://merchant.pathao.com/tracking?consignment_id=${order.pathaoTrackingCode}`, '_blank');
    }
  };

  const printLabel = () => {
    if (order.pathaoConsignmentId) {
      window.open(`https://merchant.pathao.com/print-label/${order.pathaoConsignmentId}`, '_blank');
    }
  };

  // ============================================================================
  // RENDER: NO SHIPMENT
  // ============================================================================

  if (!hasShipment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconTruck className="h-5 w-5" />
            Pathao Courier
          </CardTitle>
          <CardDescription>Create a shipment for this order</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="default">
            <IconPackage className="h-4 w-4" />
            <AlertTitle>No Shipment Created</AlertTitle>
            <AlertDescription>
              This order hasn&apos;t been shipped yet. Create a Pathao shipment to generate tracking.
            </AlertDescription>
          </Alert>

          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="mt-4 w-full">
                <IconTruck className="h-4 w-4 mr-2" />
                Create Pathao Shipment
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Pathao Shipment</DialogTitle>
                <DialogDescription>
                  Order #{order.orderNumber} - Select delivery location and confirm shipment details
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                {/* Customer Info */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Recipient:</span>
                    <p className="font-medium">{getRecipientName(order)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Phone:</span>
                    <p className="font-medium">{getRecipientPhone(order)}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Address:</span>
                    <p className="font-medium">{getShippingAddressString(order)}</p>
                  </div>
                </div>

                <Separator />

                {/* Location Selector */}
                <div>
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <IconMapPin className="h-4 w-4" />
                    Delivery Location
                  </h4>
                  <PathaoAddressSelector
                    organizationId={organizationId}
                    value={{
                      cityId: selectedCityId,
                      cityName: '',
                      zoneId: selectedZoneId,
                      zoneName: '',
                      areaId: selectedAreaId,
                      areaName: '',
                    }}
                    onChange={(value) => {
                      setSelectedCityId(value.cityId);
                      setSelectedZoneId(value.zoneId);
                      setSelectedAreaId(value.areaId);
                      setPriceInfo(null);
                    }}
                  />
                </div>

                {/* Price Calculation */}
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={calculatePrice}
                    disabled={!selectedCityId || !selectedZoneId || calculatingPrice}
                  >
                    {calculatingPrice ? (
                      <>
                        <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                        Calculating...
                      </>
                    ) : (
                      <>
                        <IconCurrencyTaka className="h-4 w-4 mr-2" />
                        Calculate Shipping Cost
                      </>
                    )}
                  </Button>

                  {priceInfo && (
                    <Alert>
                      <IconCurrencyTaka className="h-4 w-4" />
                      <AlertTitle>Shipping Cost: ৳{priceInfo.price}</AlertTitle>
                      <AlertDescription>
                        {priceInfo.discount > 0 && (
                          <span className="text-green-600">Discount: ৳{priceInfo.discount}</span>
                        )}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>

                {/* Order Summary */}
                <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Items:</span>
                    <span>{order.items?.length || 0} product(s)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Weight:</span>
                    <span>{order.items?.reduce((sum, item) => sum + (item.weight || 0.5) * item.quantity, 0).toFixed(2) || 0.5} kg</span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span>COD Amount:</span>
                    <span>৳{order.totalAmount.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={createShipment} disabled={creating || !selectedCityId || !selectedZoneId}>
                  {creating ? (
                    <>
                      <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <IconTruck className="h-4 w-4 mr-2" />
                      Create Shipment
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    );
  }

  // ============================================================================
  // RENDER: HAS SHIPMENT
  // ============================================================================

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <IconTruck className="h-5 w-5" />
              Pathao Shipment
            </CardTitle>
            <CardDescription>
              Tracking: {order.pathaoTrackingCode}
            </CardDescription>
          </div>
          <Badge variant={getStatusColor(order.pathaoStatus || '')}>
            {order.pathaoStatus || 'Unknown'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quick Actions */}
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={fetchTrackingInfo} disabled={trackingLoading}>
            {trackingLoading ? (
              <IconLoader2 className="h-4 w-4 animate-spin" />
            ) : (
              <IconRefresh className="h-4 w-4" />
            )}
            <span className="ml-1">Refresh</span>
          </Button>
          <Button variant="outline" size="sm" onClick={openTrackingPage}>
            <IconExternalLink className="h-4 w-4 mr-1" />
            Track Online
          </Button>
          <Button variant="outline" size="sm" onClick={printLabel}>
            <IconPrinter className="h-4 w-4 mr-1" />
            Print Label
          </Button>
        </div>

        {/* Tracking Details */}
        {trackingLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ) : tracking ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Recipient:</span>
                <p className="font-medium">{tracking.recipient_name}</p>
              </div>
              <div>
                <span className="text-muted-foreground">COD Amount:</span>
                <p className="font-medium">৳{tracking.cod_amount?.toLocaleString()}</p>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground">Address:</span>
                <p className="font-medium">
                  {tracking.recipient_address}, {tracking.recipient_area}, {tracking.recipient_zone}, {tracking.recipient_city}
                </p>
              </div>
            </div>

            {/* Tracking Timeline */}
            {tracking.tracking_events && tracking.tracking_events.length > 0 && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h4 className="font-medium flex items-center gap-2">
                    <IconClock className="h-4 w-4" />
                    Tracking History
                  </h4>
                  <div className="space-y-2">
                    {tracking.tracking_events.map((event, index) => (
                      <div key={index} className="flex gap-3 text-sm">
                        <div className="flex flex-col items-center">
                          <div className={`w-2 h-2 rounded-full ${index === 0 ? 'bg-primary' : 'bg-muted-foreground'}`} />
                          {index < tracking.tracking_events!.length - 1 && (
                            <div className="w-0.5 h-full bg-muted" />
                          )}
                        </div>
                        <div className="flex-1 pb-2">
                          <p className="font-medium">{event.status}</p>
                          <p className="text-muted-foreground">{event.description}</p>
                          <p className="text-xs text-muted-foreground">{formatDateTime(event.timestamp)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <Alert variant="destructive">
            <IconAlertCircle className="h-4 w-4" />
            <AlertTitle>Tracking Unavailable</AlertTitle>
            <AlertDescription>Unable to fetch tracking information. Try refreshing.</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
