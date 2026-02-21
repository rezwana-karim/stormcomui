"use client";

// src/components/orders-table.tsx
// Comprehensive production-ready orders table with TanStack Table, filtering, sorting, and pagination
// Now with Server-Sent Events (SSE) for real-time updates with polling fallback

import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { usePagination } from '@/hooks/usePagination';
import { useAsyncOperation } from '@/hooks/useAsyncOperation';
import { useOrderStream } from '@/hooks/useOrderStream';
import {
  Package,
  Eye,
  RefreshCw,
  Download,
  FileText,
  XCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Zap,
  Battery,
  Radio,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { OrderFilters } from '@/components/orders/order-filters';
import { OrdersTableSkeleton } from '@/components/orders/orders-table-skeleton';
import { CancelOrderDialog } from '@/components/orders/cancel-order-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// Update mode options - SSE (real-time) or polling fallback
const UPDATE_MODES = {
  sse: { value: 'sse', label: 'Live (SSE)', icon: Radio, description: 'Real-time Server-Sent Events - instant updates' },
  realtime: { value: 15000, label: 'Poll (15s)', icon: Zap, description: 'Polling every 15 seconds' },
  balanced: { value: 60000, label: 'Poll (60s)', icon: Clock, description: 'Polling every 60 seconds' },
  battery: { value: 300000, label: 'Poll (5m)', icon: Battery, description: 'Polling every 5 minutes' },
  disabled: { value: 0, label: 'Manual', icon: XCircle, description: 'Manual refresh only' },
} as const;

type UpdateMode = keyof typeof UPDATE_MODES;

// Get saved update mode preference from localStorage
function getStoredUpdateMode(): UpdateMode {
  if (typeof window === 'undefined') return 'sse';
  const stored = localStorage.getItem('ordersUpdateMode');
  if (stored && stored in UPDATE_MODES) {
    return stored as UpdateMode;
  }
  return 'sse'; // Default to SSE for best experience
}

// Save update mode preference to localStorage
function setStoredUpdateMode(mode: UpdateMode) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('ordersUpdateMode', mode);
  }
}

// Order type based on API response
interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  customerId: string | null;
  customerEmail: string;
  customerName: string;
  createdAt: string;
  updatedAt: string;
  items?: Array<{ id: string }>;
}

interface OrdersResponse {
  orders: Order[];
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
}

interface OrdersTableProps {
  storeId: string;
}

// Status badge colors
const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20',
  PAYMENT_FAILED: 'bg-red-500/10 text-red-500 hover:bg-red-500/20',
  PAID: 'bg-green-500/10 text-green-500 hover:bg-green-500/20',
  PROCESSING: 'bg-purple-500/10 text-purple-500 hover:bg-purple-500/20',
  SHIPPED: 'bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20',
  DELIVERED: 'bg-green-600/10 text-green-600 hover:bg-green-600/20',
  CANCELED: 'bg-gray-500/10 text-gray-500 hover:bg-gray-500/20',
  REFUNDED: 'bg-orange-500/10 text-orange-500 hover:bg-orange-500/20',
};

const paymentStatusColors: Record<string, string> = {
  PENDING: 'bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20',
  AUTHORIZED: 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20',
  PAID: 'bg-green-500/10 text-green-500 hover:bg-green-500/20',
  FAILED: 'bg-red-500/10 text-red-500 hover:bg-red-500/20',
  REFUNDED: 'bg-orange-500/10 text-orange-500 hover:bg-orange-500/20',
  DISPUTED: 'bg-purple-500/10 text-purple-500 hover:bg-purple-500/20',
};

// Format currency
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'BDT',
  }).format(amount);
};

export function OrdersTable({ storeId }: OrdersTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // State
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([]);
  
  // Use custom pagination hook
  const { updatePagination, total, totalPages } = usePagination({ 
    initialPerPage: 20 
  });
  
  // Filter state
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState(searchParams.get('paymentStatus') || 'all');
  const [dateFrom, setDateFrom] = useState<Date | undefined>(
    searchParams.get('dateFrom') ? new Date(searchParams.get('dateFrom')!) : undefined
  );
  const [dateTo, setDateTo] = useState<Date | undefined>(
    searchParams.get('dateTo') ? new Date(searchParams.get('dateTo')!) : undefined
  );
  
  // Cancel dialog state
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  
  // Invoice download state
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  
  // Use async operation hook for cancel
  const { execute: executeCancel, loading: canceling } = useAsyncOperation();

  // Smart polling state - tracks when we last checked for updates
  const [lastCheckedAt, setLastCheckedAt] = useState<string>(new Date().toISOString());
  
  // Update mode: SSE (real-time) or polling intervals
  const [updateMode, setUpdateMode] = useState<UpdateMode>('sse');
  
  // Check SSE support (must be before useOrderStream)
  const sseSupported = typeof window !== 'undefined' && 'EventSource' in window;
  
  // Load saved update mode preference on mount
  useEffect(() => {
    setUpdateMode(getStoredUpdateMode());
  }, []);

  // Ref to fetchOrders for SSE callback
  const fetchOrdersRef = useRef<(silent?: boolean) => Promise<void>>(() => Promise.resolve());
  
  // Handle update mode change
  const handleUpdateModeChange = useCallback((mode: UpdateMode) => {
    setUpdateMode(mode);
    setStoredUpdateMode(mode);
    const modeConfig = UPDATE_MODES[mode];
    toast.success(`Update mode: ${modeConfig.label}`);
  }, []);

  // SSE hook for real-time updates
  const {
    status: sseStatus,
    reconnect: sseReconnect,
  } = useOrderStream({
    storeId,
    enabled: updateMode === 'sse' && sseSupported,
    onNewOrders: (event) => {
      // Show notification for new orders
      const count = event.data?.newOrdersCount || 0;
      if (count > 0) {
        toast.info(`${count} new order${count > 1 ? 's' : ''} received!`, {
          action: {
            label: 'View',
            onClick: () => fetchOrdersRef.current?.(false),
          },
        });
        // Refresh the orders list
        fetchOrdersRef.current?.(true);
      }
    },
    onStatusChange: (status) => {
      if (status === 'error') {
        toast.error('Real-time connection lost. Falling back to polling.');
        // Auto-fallback to polling if SSE fails
        setUpdateMode('balanced');
        setStoredUpdateMode('balanced');
      }
    },
  });

  // Connection status indicator helper
  const getConnectionIndicator = useCallback((): { icon: typeof Wifi; color: string; label: string } => {
    if (updateMode !== 'sse') {
      return { icon: Clock, color: 'text-muted-foreground', label: 'Polling' };
    }
    switch (sseStatus) {
      case 'connected':
        return { icon: Wifi, color: 'text-green-500', label: 'Live' };
      case 'connecting':
        return { icon: Wifi, color: 'text-yellow-500 animate-pulse', label: 'Connecting...' };
      case 'error':
        return { icon: WifiOff, color: 'text-red-500', label: 'Disconnected' };
      default:
        return { icon: WifiOff, color: 'text-muted-foreground', label: 'Offline' };
    }
  }, [updateMode, sseStatus]);

  // Fetch orders
  // Extract page from searchParams to avoid dependency on the entire object
  const currentPageParam = searchParams.get('page') || '1';
  
  const fetchOrders = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      
      const params = new URLSearchParams({
        storeId,
        page: currentPageParam,
        perPage: '20',
      });

      if (searchQuery) {
        params.set('search', searchQuery);
      }

      if (statusFilter && statusFilter !== 'all') {
        params.set('status', statusFilter);
      }

      if (paymentStatusFilter && paymentStatusFilter !== 'all') {
        params.set('paymentStatus', paymentStatusFilter);
      }

      if (dateFrom) {
        params.set('dateFrom', dateFrom.toISOString());
      }

      if (dateTo) {
        params.set('dateTo', dateTo.toISOString());
      }

      const response = await fetch(`/api/orders?${params.toString()}`, {
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch orders');
      }

      const data: OrdersResponse = await response.json();
      setOrders(data.orders);
      updatePagination({
        total: data.pagination.total,
        totalPages: data.pagination.totalPages,
      });
      
      // Update lastCheckedAt timestamp after successful fetch
      setLastCheckedAt(new Date().toISOString());
    } catch (error) {
      console.error('Error fetching orders:', error);
      if (!silent) {
        toast.error('Failed to load orders');
      }
    } finally {
      if (!silent) setLoading(false);
      setIsInitialLoad(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, currentPageParam, searchQuery, statusFilter, paymentStatusFilter, dateFrom, dateTo]);

  // Update the ref for SSE callback
  useEffect(() => {
    fetchOrdersRef.current = fetchOrders;
  }, [fetchOrders]);

  // Store lastCheckedAt in a ref to avoid recreating checkForUpdates
  const lastCheckedAtRef = useRef(lastCheckedAt);
  
  useEffect(() => {
    lastCheckedAtRef.current = lastCheckedAt;
  }, [lastCheckedAt]);

  // Check for new orders without fetching full list (used for polling fallback)
  const checkForUpdates = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        storeId,
        since: lastCheckedAtRef.current, // Use ref instead of state
      });

      const response = await fetch(`/api/orders/check-updates?${params.toString()}`, {
        credentials: 'include',
      });
      
      if (!response.ok) {
        console.error('Failed to check for order updates');
        return;
      }

      const data = await response.json();
      
      // Only fetch full orders if there are new orders
      if (data.hasNewOrders) {
        console.log(`Found ${data.newOrdersCount} new order(s), refreshing...`);
        await fetchOrders(true); // Silent refresh
      }
    } catch (error) {
      console.error('Error checking for order updates:', error);
      // Silently fail - don't disrupt user experience
    }
  }, [storeId, fetchOrders]);

  // Use ref for checkForUpdates to prevent interval restart
  const checkForUpdatesRef = useRef(checkForUpdates);
  
  useEffect(() => {
    checkForUpdatesRef.current = checkForUpdates;
  }, [checkForUpdates]);

  /**
   * Polling fallback: Only active when updateMode is NOT 'sse'
   * 
   * When SSE is enabled, this effect does nothing.
   * When polling mode is selected, this checks for updates at the configured interval.
   */
  useEffect(() => {
    if (!storeId) return;
    
    // SSE mode uses real-time streaming, no polling needed
    if (updateMode === 'sse') return;
    
    const modeConfig = UPDATE_MODES[updateMode];
    const intervalMs = typeof modeConfig.value === 'number' ? modeConfig.value : 0;
    
    // If polling is disabled, don't set up interval
    if (intervalMs === 0) return;

    const intervalId = setInterval(() => {
      checkForUpdatesRef.current(); // Use ref to prevent interval restart
    }, intervalMs);

    return () => clearInterval(intervalId);
  }, [storeId, updateMode]); // Re-create interval when update mode changes

  // Fetch on mount and when dependencies change
  useEffect(() => {
    if (storeId) {
      fetchOrders();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, currentPageParam, searchQuery, statusFilter, paymentStatusFilter, dateFrom, dateTo]);

  // Update URL with filters
  const updateFilters = useCallback((filters: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'all') {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    router.replace(`/dashboard/orders?${params.toString()}`);
  }, [router, searchParams]);

  // Handle filter changes
  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    updateFilters({ search: value, page: '1' });
  }, [updateFilters]);

  const handleStatusChange = useCallback((value: string) => {
    setStatusFilter(value);
    updateFilters({ status: value, page: '1' });
  }, [updateFilters]);

  const handlePaymentStatusChange = useCallback((value: string) => {
    setPaymentStatusFilter(value);
    updateFilters({ paymentStatus: value, page: '1' });
  }, [updateFilters]);

  const handleDateRangeChange = useCallback((from?: Date, to?: Date) => {
    setDateFrom(from);
    setDateTo(to);
    updateFilters({
      dateFrom: from ? from.toISOString() : '',
      dateTo: to ? to.toISOString() : '',
      page: '1',
    });
  }, [updateFilters]);

  // Handle invoice download
  const handleDownloadInvoice = useCallback(async (orderId: string, orderNumber: string) => {
    try {
      console.log('═══════════════════════════════════════════════');
      console.log('📥 DASHBOARD - Starting invoice download');
      console.log('📦 Order ID:', orderId);
      console.log('📋 Order Number:', orderNumber);
      console.log('🏪 Store ID:', storeId);
      console.log('═══════════════════════════════════════════════');
      
      setDownloadingInvoiceId(orderId);

      const queryParams = new URLSearchParams({ storeId });
      const invoiceUrl = `/api/orders/${orderId}/invoice?${queryParams.toString()}`;
      console.log('🔗 Fetching:', invoiceUrl);
      
      const response = await fetch(invoiceUrl);
      console.log('📡 Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Response error:', errorText);
        throw new Error('Failed to generate invoice');
      }

      // Get the PDF blob
      const blob = await response.blob();
      console.log('📄 PDF blob size:', blob.size, 'bytes');

      // Create a download link and trigger it
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${orderNumber}-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      console.log('✅ Invoice downloaded successfully!');
      toast.success('Invoice downloaded successfully!', {
        description: `Invoice for order ${orderNumber} has been downloaded`
      });
    } catch (error) {
      console.error('❌ Error downloading invoice:', error);
      toast.error('Failed to download invoice', {
        description: error instanceof Error ? error.message : 'Please try again'
      });
    } finally {
      setDownloadingInvoiceId(null);
    }
  }, [storeId]);

  // Handle cancel order
  const handleCancelOrder = async (reason?: string) => {
    if (!orderToCancel) return;

    const result = await executeCancel(async () => {
      const response = await fetch(`/api/orders/${orderToCancel.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeId,
          reason,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to cancel order');
      }

      toast.success('Order canceled successfully');
      await fetchOrders();
      return true;
    });

    if (!result) {
      toast.error('Failed to cancel order');
    }
  };

  // Handle export to CSV
  const handleExportCSV = () => {
    try {
      // Helper to sanitize cell values to prevent CSV injection
      const sanitizeForCSV = (value: string): string => {
        if (typeof value === 'string' && /^[=+\-@]/.test(value)) {
          return "'" + value;
        }
        return value;
      };

      const headers = ['Order Number', 'Customer', 'Email', 'Status', 'Payment Status', 'Total', 'Items', 'Date'];
      const rows = orders.map(order => [
        sanitizeForCSV(order.orderNumber),
        sanitizeForCSV(order.customerName),
        sanitizeForCSV(order.customerEmail),
        sanitizeForCSV(order.status),
        sanitizeForCSV(order.paymentStatus),
        order.totalAmount.toString(),
        order.items?.length.toString() || '0',
        format(new Date(order.createdAt), 'yyyy-MM-dd HH:mm:ss'),
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `orders-export-${format(new Date(), 'yyyyMMdd-HHmmss')}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Orders exported successfully');
    } catch (error) {
      console.error('Error exporting orders:', error);
      toast.error('Failed to export orders');
    }
  };

  // TanStack Table columns definition
  const columns = useMemo<ColumnDef<Order>[]>(
    () => [
      {
        id: 'orderNumber',
        accessorKey: 'orderNumber',
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="-ml-4"
            >
              Order Number
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          );
        },
        cell: ({ row }) => (
          <div className="font-medium">{row.original.orderNumber}</div>
        ),
      },
      {
        id: 'customer',
        accessorKey: 'customerName',
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="-ml-4"
            >
              Customer
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          );
        },
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.customerName}</div>
            <div className="text-sm text-muted-foreground">{row.original.customerEmail}</div>
          </div>
        ),
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: 'Order Status',
        cell: ({ row }) => (
          <Badge variant="secondary" className={statusColors[row.original.status] || ''}>
            {row.original.status.replace('_', ' ')}
          </Badge>
        ),
      },
      {
        id: 'paymentStatus',
        accessorKey: 'paymentStatus',
        header: 'Payment',
        cell: ({ row }) => (
          <Badge variant="outline" className={paymentStatusColors[row.original.paymentStatus] || ''}>
            {row.original.paymentStatus}
          </Badge>
        ),
      },
      {
        id: 'items',
        header: 'Items',
        cell: ({ row }) => (
          <div className="text-center">
            {row.original.items?.length || 0}
          </div>
        ),
      },
      {
        id: 'totalAmount',
        accessorKey: 'totalAmount',
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="-ml-4"
            >
              Total
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          );
        },
        cell: ({ row }) => (
          <div className="font-medium">{formatCurrency(row.original.totalAmount)}</div>
        ),
      },
      {
        id: 'createdAt',
        accessorKey: 'createdAt',
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="-ml-4"
            >
              Date
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          );
        },
        cell: ({ row }) => (
          <div className="text-sm">{format(new Date(row.original.createdAt), 'MMM dd, yyyy')}</div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const order = row.original;
          const canCancel = ['PENDING', 'PROCESSING'].includes(order.status);

          return (
            <div className="flex items-center gap-2">
              {/* Direct Invoice Download Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownloadInvoice(order.id, order.orderNumber)}
                disabled={downloadingInvoiceId === order.id}
                className="h-8"
              >
                <FileText className="h-4 w-4 mr-2" />
                {downloadingInvoiceId === order.id ? 'Downloading...' : 'Invoice'}
              </Button>
              
              {/* Dropdown Menu for Other Actions */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                    <span className="sr-only">Open menu</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href={`/dashboard/orders/${order.id}`} className="flex items-center">
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="flex items-center cursor-pointer"
                    onClick={() => handleDownloadInvoice(order.id, order.orderNumber)}
                    disabled={downloadingInvoiceId === order.id}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    {downloadingInvoiceId === order.id ? 'Downloading...' : 'Download Invoice'}
                  </DropdownMenuItem>
                  {canCancel && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => {
                          setOrderToCancel(order);
                          setCancelDialogOpen(true);
                        }}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Cancel Order
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [handleDownloadInvoice, downloadingInvoiceId]
  );

  // TanStack Table instance
  const table = useReactTable({
    data: orders,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    pageCount: totalPages,
  });

  if (isInitialLoad && loading) {
    return <OrdersTableSkeleton />;
  }

  const connectionIndicator = getConnectionIndicator();
  const ConnectionIcon = connectionIndicator.icon;
  const CurrentModeIcon = UPDATE_MODES[updateMode].icon;

  return (
    <>
      <div className="flex flex-col gap-6">
        {/* Header Actions */}
        <div className="flex items-center justify-end gap-2">
          {loading && !isInitialLoad && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <RefreshCw className="h-3 w-3 animate-spin" />
              <span>Updating...</span>
            </div>
          )}
          
          {/* Connection Status Indicator */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-sm ${connectionIndicator.color}`}>
                  <ConnectionIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">{connectionIndicator.label}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>{updateMode === 'sse' ? 'Server-Sent Events connection' : 'Polling for updates'}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          {/* Update Mode Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <CurrentModeIcon className="h-4 w-4" />
                <span className="hidden sm:inline">{UPDATE_MODES[updateMode].label}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>Update Mode</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup value={updateMode} onValueChange={(v) => handleUpdateModeChange(v as UpdateMode)}>
                {(Object.entries(UPDATE_MODES) as [UpdateMode, typeof UPDATE_MODES[UpdateMode]][]).map(([key, config]) => {
                  const Icon = config.icon;
                  const isSSE = key === 'sse';
                  const isDisabled = isSSE && !sseSupported;
                  return (
                    <DropdownMenuRadioItem 
                      key={key} 
                      value={key} 
                      className="flex items-start gap-2 py-2"
                      disabled={isDisabled}
                    >
                      <Icon className="h-4 w-4 mt-0.5 shrink-0" />
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {config.label}
                          {isSSE && <Badge variant="secondary" className="ml-2 text-[10px]">Recommended</Badge>}
                        </span>
                        <span className="text-xs text-muted-foreground">{config.description}</span>
                        {isDisabled && (
                          <span className="text-xs text-red-500">Not supported in this browser</span>
                        )}
                      </div>
                    </DropdownMenuRadioItem>
                  );
                })}
              </DropdownMenuRadioGroup>
              {updateMode === 'sse' && sseStatus === 'error' && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={sseReconnect} className="text-blue-500">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Reconnect SSE
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          
          <Button variant="outline" size="sm" onClick={() => fetchOrders()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={orders.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Filters */}
        <OrderFilters
          onSearchChange={handleSearchChange}
          onStatusChange={handleStatusChange}
          onPaymentStatusChange={handlePaymentStatusChange}
          onDateRangeChange={handleDateRangeChange}
          searchValue={searchQuery}
          statusValue={statusFilter}
          paymentStatusValue={paymentStatusFilter}
          dateFrom={dateFrom}
          dateTo={dateTo}
        />

        {/* Orders Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Orders</CardTitle>
                <CardDescription>{total} total orders</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Package className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No orders found</h3>
                <p className="text-sm text-muted-foreground">
                  {searchQuery || statusFilter !== 'all' || paymentStatusFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Orders will appear here once customers place them'}
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                          {headerGroup.headers.map((header) => (
                            <TableHead key={header.id}>
                              {header.isPlaceholder
                                ? null
                                : flexRender(header.column.columnDef.header, header.getContext())}
                            </TableHead>
                          ))}
                        </TableRow>
                      ))}
                    </TableHeader>
                    <TableBody>
                      {table.getRowModel().rows.map((row) => (
                        <TableRow key={row.id}>
                          {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id}>
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-6 flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Showing {(Number(currentPageParam) - 1) * 20 + 1} to{' '}
                      {Math.min(Number(currentPageParam) * 20, total)} of {total} orders
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPageParam === '1'}
                        onClick={() => updateFilters({ page: String(Number(currentPageParam) - 1) })}
                      >
                        <ChevronLeft className="h-4 w-4 mr-2" />
                        Previous
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        Page {currentPageParam} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={Number(currentPageParam) === totalPages}
                        onClick={() => updateFilters({ page: String(Number(currentPageParam) + 1) })}
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cancel Order Dialog */}
      {orderToCancel && (
        <CancelOrderDialog
          open={cancelDialogOpen}
          onOpenChange={setCancelDialogOpen}
          onCancel={handleCancelOrder}
          orderNumber={orderToCancel.orderNumber}
          loading={canceling}
        />
      )}
    </>
  );
}
