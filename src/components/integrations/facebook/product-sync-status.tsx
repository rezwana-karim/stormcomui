/**
 * Product Sync Status Component
 * 
 * Data table showing product synchronization status with Facebook Shop.
 * Supports bulk actions and individual product sync.
 * 
 * @module components/integrations/facebook/product-sync-status
 */

'use client';

import { useState } from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  getFilteredRowModel,
  ColumnFiltersState,
} from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { RefreshCw, ExternalLink, Search } from 'lucide-react';
import { toast } from 'sonner';

interface Product {
  id: string;
  name: string;
  sku: string;
  thumbnail?: string;
  facebookSyncStatus: 'synced' | 'pending' | 'failed' | 'not_synced';
  lastSyncedAt?: string;
  facebookProductId?: string;
}

interface ProductSyncStatusProps {
  products: Product[];
  onRefresh?: () => void;
}

export function ProductSyncStatus({ products, onRefresh }: ProductSyncStatusProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [rowSelection, setRowSelection] = useState({});
  const [syncing, setSyncing] = useState(false);

  const handleSyncSelected = async () => {
    const selectedRows = table.getFilteredSelectedRowModel().rows;
    const productIds = selectedRows.map(row => row.original.id);

    if (productIds.length === 0) {
      toast.error('Please select products to sync');
      return;
    }

    setSyncing(true);
    try {
      const response = await fetch('/api/facebook/products/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productIds }),
      });

      if (!response.ok) throw new Error('Sync failed');

      toast.success(`Syncing ${productIds.length} product${productIds.length > 1 ? 's' : ''}...`);
      setRowSelection({});
      onRefresh?.();
    } catch (error) {
      toast.error('Failed to sync products');
      console.error('Sync error:', error);
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      const response = await fetch('/api/facebook/products/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ syncAll: true }),
      });

      if (!response.ok) throw new Error('Sync failed');

      toast.success('Syncing all products...');
      onRefresh?.();
    } catch (error) {
      toast.error('Failed to sync products');
      console.error('Sync error:', error);
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncSingle = async (productId: string) => {
    try {
      const response = await fetch('/api/facebook/products/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productIds: [productId] }),
      });

      if (!response.ok) throw new Error('Sync failed');

      toast.success('Product sync started');
      onRefresh?.();
    } catch (error) {
      toast.error('Failed to sync product');
      console.error('Sync error:', error);
    }
  };

  const getSyncStatusBadge = (status: Product['facebookSyncStatus']) => {
    const variants: Record<Product['facebookSyncStatus'], { variant: 'default' | 'secondary' | 'destructive' | 'outline'; label: string }> = {
      synced: { variant: 'default', label: 'Synced' },
      pending: { variant: 'secondary', label: 'Pending' },
      failed: { variant: 'destructive', label: 'Failed' },
      not_synced: { variant: 'outline', label: 'Not Synced' },
    };
    
    const config = variants[status];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const columns: ColumnDef<Product>[] = [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: 'name',
      header: 'Product',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          {row.original.thumbnail ? (
            <img
              src={row.original.thumbnail}
              alt={row.original.name}
              className="h-10 w-10 rounded object-cover"
            />
          ) : (
            <div className="h-10 w-10 rounded bg-muted flex items-center justify-center">
              <span className="text-xs text-muted-foreground">No img</span>
            </div>
          )}
          <div>
            <div className="font-medium">{row.original.name}</div>
            <div className="text-sm text-muted-foreground">{row.original.sku}</div>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'facebookSyncStatus',
      header: 'Sync Status',
      cell: ({ row }) => getSyncStatusBadge(row.original.facebookSyncStatus),
    },
    {
      accessorKey: 'lastSyncedAt',
      header: 'Last Synced',
      cell: ({ row }) => {
        if (!row.original.lastSyncedAt) return <span className="text-muted-foreground">Never</span>;
        return new Date(row.original.lastSyncedAt).toLocaleString();
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleSyncSingle(row.original.id)}
            disabled={syncing}
            className="gap-1"
          >
            <RefreshCw className="h-3 w-3" />
            Sync
          </Button>
          {row.original.facebookProductId && (
            <Button
              size="sm"
              variant="ghost"
              asChild
            >
              <a
                href={`https://facebook.com/${row.original.facebookProductId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="gap-1"
              >
                <ExternalLink className="h-3 w-3" />
                View
              </a>
            </Button>
          )}
        </div>
      ),
    },
  ];

  const table = useReactTable({
    data: products,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      rowSelection,
    },
  });

  const selectedCount = table.getFilteredSelectedRowModel().rows.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
            onChange={(event) =>
              table.getColumn('name')?.setFilterValue(event.target.value)
            }
            className="pl-8"
          />
        </div>
        <div className="flex items-center gap-2">
          {selectedCount > 0 && (
            <Button
              size="sm"
              onClick={handleSyncSelected}
              disabled={syncing}
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              Sync Selected ({selectedCount})
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={handleSyncAll}
            disabled={syncing}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            Sync All
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No products found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {selectedCount > 0 && `${selectedCount} of ${table.getFilteredRowModel().rows.length} row(s) selected`}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
