'use client';

// src/app/dashboard/stores/[storeId]/shipping/shipments/shipments-client.tsx
// Client component for shipments management

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  IconTruck,
  IconPackage,
  IconRefresh,
  IconExternalLink,
  IconSearch,
  IconLoader2,
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconSettings,
  IconPlus,
} from '@tabler/icons-react';
import { toast } from 'sonner';

// ============================================================================
// TYPES
// ============================================================================

interface ShipmentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  totalAmount: number;
  status: string;
  shippingStatus: string;
  pathaoConsignmentId: string | null;
  pathaoStatus: string | null;
  createdAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
}

interface ShipmentsClientProps {
  storeId: string;
  organizationId: string;
  pathaoEnabled: boolean;
  pathaoStoreName: string | null;
  pathaoMode: string | null;
  stats: {
    total: number;
    pending: number;
    byStatus: Record<string, number>;
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getStatusBadgeVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const statusLower = status?.toLowerCase() || '';
  if (statusLower.includes('delivered')) return 'default';
  if (statusLower.includes('return') || statusLower.includes('cancel') || statusLower.includes('fail')) return 'destructive';
  if (statusLower.includes('transit') || statusLower.includes('shipping') || statusLower.includes('pickup')) return 'secondary';
  return 'outline';
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-BD', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ============================================================================
// COMPONENT
// ============================================================================

export function ShipmentsClient({
  storeId,
  organizationId: _organizationId,
  pathaoEnabled,
  pathaoStoreName,
  pathaoMode,
  stats,
}: ShipmentsClientProps) {
  const [shipments, setShipments] = useState<ShipmentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [trackingDialogOpen, setTrackingDialogOpen] = useState(false);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  // Fetch shipments
  const fetchShipments = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        storeId,
        type: statusFilter === 'pending' ? 'pending' : 'shipped',
      });
      if (searchQuery) queryParams.append('search', searchQuery);
      if (statusFilter && statusFilter !== 'all' && statusFilter !== 'pending') {
        queryParams.append('shippingStatus', statusFilter);
      }

      const res = await fetch(`/api/shipping/pathao/shipments?${queryParams}`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setShipments(data.orders || []);
      } else {
        toast.error('Failed to fetch shipments');
      }
    } catch (error) {
      console.error('Fetch shipments error:', error);
      toast.error('Failed to fetch shipments');
    } finally {
      setLoading(false);
    }
  }, [storeId, searchQuery, statusFilter]);

  useEffect(() => {
    fetchShipments();
  }, [fetchShipments]);

  // Toggle selection
  const toggleSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Select all
  const toggleSelectAll = () => {
    if (selectedIds.length === shipments.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(shipments.map((s) => s.id));
    }
  };

  // Bulk create shipments
  const bulkCreateShipments = async () => {
    if (selectedIds.length === 0) {
      toast.error('Select orders to create shipments');
      return;
    }

    setBulkProcessing(true);
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    for (const orderId of selectedIds) {
      try {
        const res = await fetch('/api/shipping/pathao/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId }),
        });

        if (res.ok) {
          successCount++;
        } else {
          errorCount++;
          // Get error details from response
          const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
          const errorMsg = errorData.error || 'Failed to create shipment';
          errors.push(errorMsg);
        }
      } catch (error) {
        errorCount++;
        errors.push(error instanceof Error ? error.message : 'Network error');
      }
    }

    if (successCount > 0) {
      toast.success(`Created ${successCount} shipment(s)`);
    }
    if (errorCount > 0) {
      // Show the first unique error message
      const uniqueErrors = [...new Set(errors)];
      toast.error(`Failed to create ${errorCount} shipment(s): ${uniqueErrors[0]}`);
    }

    setSelectedIds([]);
    fetchShipments();
    setBulkProcessing(false);
  };

  // Sync tracking status
  const syncTrackingStatus = async (orderId: string) => {
    const order = shipments.find((s) => s.id === orderId);
    if (!order?.pathaoConsignmentId) return;

    try {
      const res = await fetch(`/api/shipping/pathao/track/${order.pathaoConsignmentId}`, {
        credentials: 'include',
      });
      if (res.ok) {
        toast.success('Tracking status updated');
        fetchShipments();
      } else {
        toast.error('Failed to sync tracking');
      }
    } catch {
      toast.error('Failed to sync tracking');
    }
  };

  // Open tracking details
  const openTrackingDetails = (orderId: string) => {
    setTrackingOrderId(orderId);
    setTrackingDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Configuration Status */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IconTruck className="h-5 w-5" />
              <CardTitle className="text-lg">Pathao Configuration</CardTitle>
            </div>
            <Link href={`/dashboard/stores/${storeId}/shipping`}>
              <Button variant="outline" size="sm">
                <IconSettings className="h-4 w-4 mr-2" />
                Settings
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Badge variant={pathaoEnabled ? 'default' : 'destructive'}>
              {pathaoEnabled ? 'Enabled' : 'Disabled'}
            </Badge>
            {pathaoStoreName && (
              <span className="text-sm text-muted-foreground">
                Pickup store: {pathaoStoreName}
              </span>
            )}
            <Badge variant="outline">
              {pathaoMode === 'production' ? '🔴 Production' : '🟡 Sandbox'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Shipments</CardTitle>
            <IconPackage className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <IconClock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pending}</div>
            <p className="text-xs text-muted-foreground">Ready to ship</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Transit</CardTitle>
            <IconTruck className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.byStatus['IN_TRANSIT'] || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivered</CardTitle>
            <IconCheck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.byStatus['DELIVERED'] || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Shipments</CardTitle>
          <CardDescription>View and manage all Pathao shipments</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-2">
              <div className="relative">
                <IconSearch className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search orders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 w-[250px]"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Shipments</SelectItem>
                  <SelectItem value="pending">Pending (Not Shipped)</SelectItem>
                  <SelectItem value="PROCESSING">Processing</SelectItem>
                  <SelectItem value="SHIPPED">Shipped</SelectItem>
                  <SelectItem value="IN_TRANSIT">In Transit</SelectItem>
                  <SelectItem value="OUT_FOR_DELIVERY">Out for Delivery</SelectItem>
                  <SelectItem value="DELIVERED">Delivered</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                  <SelectItem value="RETURNED">Returned</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" onClick={fetchShipments}>
                <IconRefresh className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex gap-2">
              {selectedIds.length > 0 && statusFilter === 'pending' && (
                <Button onClick={bulkCreateShipments} disabled={bulkProcessing}>
                  {bulkProcessing ? (
                    <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <IconPlus className="h-4 w-4 mr-2" />
                  )}
                  Create {selectedIds.length} Shipment(s)
                </Button>
              )}
            </div>
          </div>

          {/* Shipments Table */}
          <div className="mt-4 rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40px]">
                    <Checkbox
                      checked={selectedIds.length === shipments.length && shipments.length > 0}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tracking</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center">
                      <IconLoader2 className="h-6 w-6 animate-spin mx-auto" />
                    </TableCell>
                  </TableRow>
                ) : shipments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <IconPackage className="h-8 w-8" />
                        <p>No shipments found</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  shipments.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.includes(order.id)}
                          onCheckedChange={() => toggleSelection(order.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/dashboard/orders/${order.id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{order.customerName}</div>
                        <div className="text-sm text-muted-foreground">{order.customerPhone}</div>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {order.shippingAddress}
                      </TableCell>
                      <TableCell>৳{order.totalAmount.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(order.shippingStatus || order.status)}>
                          {order.shippingStatus || order.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {order.pathaoConsignmentId ? (
                          <div className="flex items-center gap-1">
                            <span className="text-sm font-mono">{order.pathaoConsignmentId}</span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => openTrackingDetails(order.id)}
                            >
                              <IconExternalLink className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>{formatDate(order.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {order.pathaoConsignmentId ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => syncTrackingStatus(order.id)}
                            >
                              <IconRefresh className="h-4 w-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedIds([order.id]);
                                bulkCreateShipments();
                              }}
                              disabled={!pathaoEnabled}
                            >
                              Ship
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Tracking Dialog */}
      <Dialog open={trackingDialogOpen} onOpenChange={setTrackingDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Tracking Details</DialogTitle>
            <DialogDescription>
              View shipment tracking information
            </DialogDescription>
          </DialogHeader>
          {trackingOrderId && (
            <TrackingDetails
              orderId={trackingOrderId}
              consignmentId={shipments.find((s) => s.id === trackingOrderId)?.pathaoConsignmentId || ''}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================================================
// TRACKING DETAILS SUBCOMPONENT
// ============================================================================

function TrackingDetails({ orderId: _orderId, consignmentId }: { orderId: string; consignmentId: string }) {
  const [tracking, setTracking] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTracking() {
      if (!consignmentId) {
        setError('No consignment ID');
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`/api/shipping/pathao/track/${consignmentId}`, {
          credentials: 'include',
        });
        if (res.ok) {
          const data = await res.json();
          setTracking(data);
        } else {
          setError('Failed to fetch tracking info');
        }
      } catch {
        setError('Failed to fetch tracking');
      } finally {
        setLoading(false);
      }
    }

    fetchTracking();
  }, [consignmentId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <IconLoader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 text-destructive py-4">
        <IconAlertCircle className="h-5 w-5" />
        <span>{error}</span>
      </div>
    );
  }

  if (!tracking) return null;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="text-sm text-muted-foreground">Consignment ID</p>
          <p className="font-mono font-medium">{consignmentId}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Status</p>
          <Badge variant={getStatusBadgeVariant(String(tracking.order_status || ''))}>
            {String(tracking.order_status || 'Unknown')}
          </Badge>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Recipient</p>
          <p className="font-medium">{String(tracking.recipient_name || '-')}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Phone</p>
          <p className="font-medium">{String(tracking.recipient_phone || '-')}</p>
        </div>
        <div className="md:col-span-2">
          <p className="text-sm text-muted-foreground">Address</p>
          <p className="font-medium">{String(tracking.recipient_address || '-')}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">COD Amount</p>
          <p className="font-medium">৳{Number(tracking.amount_to_collect || 0).toLocaleString()}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Delivery Fee</p>
          <p className="font-medium">৳{Number(tracking.delivery_fee || 0).toLocaleString()}</p>
        </div>
      </div>
    </div>
  );
}
