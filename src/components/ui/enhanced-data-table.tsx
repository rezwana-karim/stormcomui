"use client";

/**
 * Enhanced Data Table Component
 * 
 * Features:
 * - Column Resizing: Drag column borders to resize
 * - Column Pinning: Pin columns to left/right for sticky behavior
 * - Virtualization: Efficient rendering for 1000+ rows
 * - Sorting, Filtering, Selection: Full TanStack Table features
 * 
 * @see COMPREHENSIVE_ENHANCEMENT_PLAN.md - Phase 3.2 Data Table Enhancements
 */

import * as React from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  ColumnPinningState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  Row,
  SortingState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconLayoutColumns,
  IconPin,
  IconPinFilled,
} from "@tabler/icons-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ============================================================================
// Types
// ============================================================================

export interface EnhancedDataTableProps<TData> {
  /** Column definitions from TanStack Table */
  columns: ColumnDef<TData>[];
  /** Data array to display */
  data: TData[];
  /** Unique row ID accessor (defaults to 'id') */
  getRowId?: (row: TData) => string;
  /** Enable row selection */
  enableRowSelection?: boolean;
  /** Enable column resizing */
  enableColumnResizing?: boolean;
  /** Enable column pinning */
  enableColumnPinning?: boolean;
  /** Enable virtualization for large datasets */
  enableVirtualization?: boolean;
  /** Estimated row height for virtualization (default: 52) */
  estimatedRowHeight?: number;
  /** Maximum table height for virtualization (default: 600) */
  maxHeight?: number;
  /** Initial column pinning state */
  initialColumnPinning?: ColumnPinningState;
  /** Callback when row selection changes */
  onRowSelectionChange?: (selectedRows: Record<string, boolean>) => void;
  /** Page size options */
  pageSizeOptions?: number[];
  /** Show column visibility toggle */
  showColumnVisibilityToggle?: boolean;
  /** Show pagination */
  showPagination?: boolean;
  /** Custom className for the table container */
  className?: string;
  /** Loading state */
  isLoading?: boolean;
  /** Skeleton row count when loading */
  skeletonRowCount?: number;
}

// ============================================================================
// Column Resize Handle
// ============================================================================

function ColumnResizeHandle({
  header,
  isResizing,
}: {
  header: { getResizeHandler: () => (e: unknown) => void };
  isResizing: boolean;
}) {
  return (
    <div
      onMouseDown={header.getResizeHandler()}
      onTouchStart={header.getResizeHandler()}
      className={cn(
        "absolute right-0 top-0 h-full w-1 cursor-col-resize select-none touch-none",
        "hover:bg-primary/50 active:bg-primary",
        isResizing && "bg-primary"
      )}
    />
  );
}

// ============================================================================
// Virtualized Table Body
// ============================================================================

function VirtualizedTableBody<TData>({
  rows,
  parentRef,
  estimatedRowHeight,
  maxHeight,
  renderRow,
}: {
  rows: Row<TData>[];
  parentRef: React.RefObject<HTMLDivElement>;
  estimatedRowHeight: number;
  maxHeight: number;
  renderRow: (row: Row<TData>, virtualRow: { index: number; start: number; size: number }) => React.ReactNode;
}) {
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => estimatedRowHeight,
    overscan: 10,
  });

  const virtualRows = virtualizer.getVirtualItems();
  const totalSize = virtualizer.getTotalSize();

  return (
    <div
      ref={parentRef as React.RefObject<HTMLDivElement>}
      className="overflow-auto"
      style={{ maxHeight, contain: "strict" }}
    >
      <div style={{ height: `${totalSize}px`, width: "100%", position: "relative" }}>
        {virtualRows.map((virtualRow) => {
          const row = rows[virtualRow.index];
          return renderRow(row, virtualRow);
        })}
      </div>
    </div>
  );
}

// ============================================================================
// Enhanced Data Table Component
// ============================================================================

export function EnhancedDataTable<TData>({
  columns,
  data,
  getRowId = (row) => (row as { id: string }).id,
  enableRowSelection = false,
  enableColumnResizing = true,
  enableColumnPinning = true,
  enableVirtualization = false,
  estimatedRowHeight = 52,
  maxHeight = 600,
  initialColumnPinning = { left: [], right: [] },
  onRowSelectionChange,
  pageSizeOptions = [10, 25, 50, 100],
  showColumnVisibilityToggle = true,
  showPagination = true,
  className,
  isLoading = false,
  skeletonRowCount = 5,
}: EnhancedDataTableProps<TData>) {
  // State
  const [rowSelection, setRowSelection] = React.useState<Record<string, boolean>>({});
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnPinning, setColumnPinning] = React.useState<ColumnPinningState>(initialColumnPinning);
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize: pageSizeOptions[0] });

  // Virtualization ref
  const parentRef = React.useRef<HTMLDivElement>(null);

  // Build columns with selection if enabled
  const tableColumns = React.useMemo(() => {
    if (!enableRowSelection) return columns;

    const selectColumn: ColumnDef<TData> = {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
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
      enableResizing: false,
      size: 40,
    };

    return [selectColumn, ...columns];
  }, [columns, enableRowSelection]);

  // The react compiler warns about memoizing functions returned from TanStack's useReactTable API.
  // This is intentional: disable the incompatible-library check for this call so the compiler
  // doesn't try to memoize the returned functions and trigger stale UI errors.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns: tableColumns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      columnPinning,
      pagination,
    },
    getRowId,
    enableRowSelection,
    enableColumnResizing,
    columnResizeMode: "onChange",
    onRowSelectionChange: (updater) => {
      const newSelection = typeof updater === "function" ? updater(rowSelection) : updater;
      setRowSelection(newSelection);
      onRowSelectionChange?.(newSelection);
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnPinningChange: setColumnPinning,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: enableVirtualization ? undefined : getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // Get pinned column styles
  const getPinnedStyle = <T,>(column: import("@tanstack/react-table").Column<T, unknown>): React.CSSProperties => {
    const isPinned = column.getIsPinned();
    if (!isPinned) return {};

    return {
      position: "sticky",
      left: isPinned === "left" ? column.getStart("left") : undefined,
      right: isPinned === "right" ? column.getAfter("right") : undefined,
      zIndex: 1,
      backgroundColor: "hsl(var(--background))",
    };
  };

  // Render row (used for both regular and virtualized rendering)
  const renderRow = (row: Row<TData>, style?: React.CSSProperties) => (
    <TableRow
      key={row.id}
      data-state={row.getIsSelected() && "selected"}
      style={style}
    >
      {row.getVisibleCells().map((cell) => (
        <TableCell
          key={cell.id}
          style={{
            width: cell.column.getSize(),
            minWidth: cell.column.columnDef.minSize,
            maxWidth: cell.column.columnDef.maxSize,
            ...getPinnedStyle(cell.column),
          }}
        >
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ))}
    </TableRow>
  );

  // Loading skeleton
  if (isLoading) {
    return (
      <div className={cn("rounded-md border", className)}>
        <Table>
          <TableHeader>
            <TableRow>
              {tableColumns.slice(0, 5).map((_, i) => (
                <TableHead key={i}>
                  <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: skeletonRowCount }).map((_, i) => (
              <TableRow key={i}>
                {tableColumns.slice(0, 5).map((_, j) => (
                  <TableCell key={j}>
                    <div className="h-4 w-full animate-pulse rounded bg-muted" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  const rows = enableVirtualization ? table.getRowModel().rows : table.getRowModel().rows;

  return (
    <div className={cn("space-y-4", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2">
        {/* Selected count */}
        {enableRowSelection && Object.keys(rowSelection).filter((k) => rowSelection[k]).length > 0 && (
          <div className="text-sm text-muted-foreground">
            {Object.keys(rowSelection).filter((k) => rowSelection[k]).length} of {data.length} row(s) selected
          </div>
        )}
        <div className="flex-1" />

        {/* Column visibility toggle */}
        {showColumnVisibilityToggle && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <IconLayoutColumns className="mr-2 h-4 w-4" />
                Columns
                <IconChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[200px]">
              {table
                .getAllColumns()
                .filter((column) => column.getCanHide())
                .map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) => column.toggleVisibility(!!value)}
                  >
                    <span className="flex items-center gap-2">
                      {column.id}
                      {enableColumnPinning && column.getIsPinned() && (
                        <IconPinFilled className="h-3 w-3 text-primary" />
                      )}
                    </span>
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Table */}
      <div className="rounded-md border overflow-hidden">
        {enableVirtualization ? (
          <VirtualizedTableBody
            rows={rows}
            parentRef={parentRef as React.RefObject<HTMLDivElement>}
            estimatedRowHeight={estimatedRowHeight}
            maxHeight={maxHeight}
            renderRow={(row, virtualRow) => (
              <div
                key={row.id}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                {renderRow(row)}
              </div>
            )}
          />
        ) : (
          <Table style={{ width: table.getCenterTotalSize() }}>
            <TableHeader className="bg-muted/50 sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      style={{
                        width: header.getSize(),
                        position: "relative",
                        ...getPinnedStyle(header.column),
                      }}
                    >
                      <div className="flex items-center gap-2">
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                        
                        {/* Pin toggle */}
                        {enableColumnPinning && header.column.getCanPin() && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => {
                              if (header.column.getIsPinned()) {
                                header.column.pin(false);
                              } else {
                                header.column.pin("left");
                              }
                            }}
                          >
                            {header.column.getIsPinned() ? (
                              <IconPinFilled className="h-3 w-3 text-primary" />
                            ) : (
                              <IconPin className="h-3 w-3 text-muted-foreground" />
                            )}
                          </Button>
                        )}
                      </div>

                      {/* Resize handle */}
                      {enableColumnResizing && header.column.getCanResize() && (
                        <ColumnResizeHandle
                          header={header}
                          isResizing={header.column.getIsResizing()}
                        />
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {rows.length ? (
                rows.map((row) => renderRow(row))
              ) : (
                <TableRow>
                  <TableCell colSpan={tableColumns.length} className="h-24 text-center">
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Pagination */}
      {showPagination && !enableVirtualization && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Rows per page</span>
            <Select
              value={String(pagination.pageSize)}
              onValueChange={(value) => setPagination((p) => ({ ...p, pageSize: Number(value), pageIndex: 0 }))}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <IconChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <IconChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <IconChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <IconChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EnhancedDataTable;
