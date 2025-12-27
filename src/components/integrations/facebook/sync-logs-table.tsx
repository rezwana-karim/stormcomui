/**
 * Sync Logs Table Component
 * 
 * Data table showing Facebook integration sync logs.
 * Displays operations, entities, status, and error messages.
 * 
 * @module components/integrations/facebook/sync-logs-table
 */

'use client';

import React, { useState } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CheckCircle, XCircle, ChevronDown, ChevronRight } from 'lucide-react';

interface SyncLog {
  id: string;
  operation: 'CREATE_PRODUCT' | 'UPDATE_PRODUCT' | 'DELETE_PRODUCT' | 'SYNC_ORDER' | 'SYNC_MESSAGE' | 'WEBHOOK';
  entityType: string;
  entityName: string;
  status: 'success' | 'failed';
  error?: string;
  createdAt: string;
}

interface SyncLogsTableProps {
  logs: SyncLog[];
  onRefresh?: () => void;
}

export function SyncLogsTable({ logs }: SyncLogsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  const toggleRow = (rowId: string) => {
    setExpandedRows((prev) => ({
      ...prev,
      [rowId]: !prev[rowId],
    }));
  };

  const getOperationBadge = (operation: SyncLog['operation']) => {
    const colors: Record<SyncLog['operation'], string> = {
      CREATE_PRODUCT: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      UPDATE_PRODUCT: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      DELETE_PRODUCT: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      SYNC_ORDER: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      SYNC_MESSAGE: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      WEBHOOK: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
    };
    
    return (
      <Badge variant="secondary" className={colors[operation]}>
        {operation.replace(/_/g, ' ')}
      </Badge>
    );
  };

  const columns: ColumnDef<SyncLog>[] = [
    {
      id: 'expand',
      header: () => null,
      cell: ({ row }) => {
        if (!row.original.error) return null;
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => toggleRow(row.id)}
            className="h-6 w-6 p-0"
          >
            {expandedRows[row.id] ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </Button>
        );
      },
    },
    {
      accessorKey: 'operation',
      header: 'Operation',
      cell: ({ row }) => getOperationBadge(row.original.operation),
    },
    {
      accessorKey: 'entityName',
      header: 'Entity',
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.entityName}</div>
          <div className="text-xs text-muted-foreground">{row.original.entityType}</div>
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {row.original.status === 'success' ? (
            <>
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-green-600 dark:text-green-400 font-medium">Success</span>
            </>
          ) : (
            <>
              <XCircle className="h-4 w-4 text-red-600" />
              <span className="text-red-600 dark:text-red-400 font-medium">Failed</span>
            </>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Timestamp',
      cell: ({ row }) => {
        const date = new Date(row.original.createdAt);
        // Use ISO format to avoid SSR/CSR hydration mismatch
        const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
        const timeStr = date.toISOString().split('T')[1].split('.')[0]; // HH:MM:SS
        return (
          <div className="text-sm">
            <div>{dateStr}</div>
            <div className="text-xs text-muted-foreground">{timeStr}</div>
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data: logs,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    state: {
      sorting,
      columnFilters,
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <Select
          value={(table.getColumn('operation')?.getFilterValue() as string) ?? 'all'}
          onValueChange={(value) =>
            table.getColumn('operation')?.setFilterValue(value === 'all' ? '' : value)
          }
        >
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="Filter by operation" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Operations</SelectItem>
            <SelectItem value="CREATE_PRODUCT">Create Product</SelectItem>
            <SelectItem value="UPDATE_PRODUCT">Update Product</SelectItem>
            <SelectItem value="DELETE_PRODUCT">Delete Product</SelectItem>
            <SelectItem value="SYNC_ORDER">Sync Order</SelectItem>
            <SelectItem value="SYNC_MESSAGE">Sync Message</SelectItem>
            <SelectItem value="WEBHOOK">Webhook</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={(table.getColumn('status')?.getFilterValue() as string) ?? 'all'}
          onValueChange={(value) =>
            table.getColumn('status')?.setFilterValue(value === 'all' ? '' : value)
          }
        >
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="success">Success</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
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
                <React.Fragment key={row.id}>
                  <TableRow>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                  {row.original.error && expandedRows[row.id] && (
                    <TableRow>
                      <TableCell colSpan={columns.length} className="bg-red-50 dark:bg-red-950/20">
                        <div className="p-3">
                          <p className="text-sm font-medium text-red-900 dark:text-red-100 mb-1">
                            Error Details:
                          </p>
                          <p className="text-sm text-red-700 dark:text-red-300 font-mono">
                            {row.original.error}
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <p className="text-muted-foreground">No sync logs found</p>
                    <p className="text-sm text-muted-foreground">
                      Sync operations will be logged here
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {table.getFilteredRowModel().rows.length} log(s) found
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
