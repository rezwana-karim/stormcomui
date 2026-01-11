/**
 * List Page Pattern
 * 
 * Reusable pattern for data table pages with:
 * - Search/filter functionality
 * - Column sorting
 * - Pagination
 * - Bulk actions
 * - Row actions (edit, delete, etc.)
 * - Export capability
 * 
 * Used by: Items List, Suppliers List, POs List, SOs List, etc.
 */

"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  IconSearch,
  IconFilter,
  IconDownload,
  IconPlus,
  IconRefresh,
} from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export interface ListPageColumn<T = unknown> {
  key: string
  label: string
  sortable?: boolean
  render?: (item: T) => React.ReactNode
}

export interface ListPageFilter {
  key: string
  label: string
  type: "select" | "text" | "date"
  options?: { label: string; value: string }[]
}

export interface ListPageAction<T = unknown> {
  label: string
  icon?: React.ComponentType<{ className?: string }>
  onClick: (item: T) => void | Promise<void>
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost"
  hidden?: (item: T) => boolean
}

export interface ListPageBulkAction<T = unknown> {
  label: string
  icon?: React.ComponentType<{ className?: string }>
  onClick: (items: T[]) => void | Promise<void>
  variant?: "default" | "destructive" | "outline"
}

export interface ListPageProps<T = unknown> {
  title: string
  description?: string
  data: T[]
  columns: ListPageColumn<T>[]
  filters?: ListPageFilter[]
  actions?: ListPageAction<T>[]
  bulkActions?: ListPageBulkAction<T>[]
  onSearch?: (query: string) => void
  onFilter?: (filterKey: string, value: string) => void
  onSort?: (column: string, direction: "asc" | "desc") => void
  onRefresh?: () => void
  onExport?: () => void
  createHref?: string
  createLabel?: string
  totalCount?: number
  pageSize?: number
  currentPage?: number
  onPageChange?: (page: number) => void
  isLoading?: boolean
  emptyMessage?: string
  emptyAction?: {
    label: string
    href: string
  }
}

export function ListPage<T extends { id: string }>({
  title,
  description,
  data,
  columns,
  filters,
  actions,
  bulkActions,
  onSearch,
  onFilter,
  onSort,
  onRefresh,
  onExport,
  createHref,
  createLabel = "Create New",
  totalCount,
  pageSize = 20,
  currentPage = 1,
  onPageChange,
  isLoading,
  emptyMessage = "No items found",
  emptyAction,
}: ListPageProps<T>) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [selectedItems, setSelectedItems] = React.useState<string[]>([])
  const [searchQuery, setSearchQuery] = React.useState(
    searchParams.get("search") || ""
  )

  const handleSearch = React.useCallback(
    (value: string) => {
      setSearchQuery(value)
      onSearch?.(value)
    },
    [onSearch]
  )

  const handleSelectAll = () => {
    if (selectedItems.length === data.length) {
      setSelectedItems([])
    } else {
      setSelectedItems(data.map((item) => item.id))
    }
  }

  const handleSelectItem = (id: string) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    )
  }

  const selectedCount = selectedItems.length
  const isAllSelected = selectedCount === data.length && data.length > 0

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {description && (
            <p className="text-muted-foreground">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {onRefresh && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isLoading}
            >
              <IconRefresh className="mr-2 size-4" />
              Refresh
            </Button>
          )}
          {onExport && (
            <Button variant="outline" size="sm" onClick={onExport}>
              <IconDownload className="mr-2 size-4" />
              Export
            </Button>
          )}
          {createHref && (
            <Button size="sm" onClick={() => router.push(createHref)}>
              <IconPlus className="mr-2 size-4" />
              {createLabel}
            </Button>
          )}
        </div>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            {/* Search */}
            <div className="relative flex-1">
              <IconSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Filters */}
            {filters?.map((filter) => (
              <div key={filter.key} className="w-full md:w-48">
                {filter.type === "select" && (
                  <Select
                    onValueChange={(value) => onFilter?.(filter.key, value)}
                    defaultValue={searchParams.get(filter.key) || ""}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={filter.label} />
                    </SelectTrigger>
                    <SelectContent>
                      {filter.options?.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions */}
      {bulkActions && selectedCount > 0 && (
        <Card>
          <CardContent className="py-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {selectedCount} item{selectedCount !== 1 ? "s" : ""} selected
              </span>
              <div className="flex gap-2">
                {bulkActions.map((action, index) => (
                  <Button
                    key={index}
                    variant={action.variant}
                    size="sm"
                    onClick={() => {
                      const items = data.filter((item) =>
                        selectedItems.includes(item.id)
                      )
                      action.onClick(items)
                    }}
                  >
                    {action.icon && <action.icon className="mr-2 size-4" />}
                    {action.label}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Data Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="text-muted-foreground">Loading...</div>
            </div>
          ) : data.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2">
              <p className="text-muted-foreground">{emptyMessage}</p>
              {emptyAction && (
                <Button
                  variant="outline"
                  onClick={() => router.push(emptyAction.href)}
                >
                  {emptyAction.label}
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b bg-muted/50">
                  <tr>
                    {bulkActions && (
                      <th className="w-12 p-4">
                        <input
                          type="checkbox"
                          checked={isAllSelected}
                          onChange={handleSelectAll}
                          className="cursor-pointer"
                        />
                      </th>
                    )}
                    {columns.map((column) => (
                      <th
                        key={column.key}
                        className="p-4 text-left text-sm font-medium"
                      >
                        {column.label}
                      </th>
                    ))}
                    {actions && (
                      <th className="w-24 p-4 text-right text-sm font-medium">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/50">
                      {bulkActions && (
                        <td className="p-4">
                          <input
                            type="checkbox"
                            checked={selectedItems.includes(item.id)}
                            onChange={() => handleSelectItem(item.id)}
                            className="cursor-pointer"
                          />
                        </td>
                      )}
                      {columns.map((column) => (
                        <td key={column.key} className="p-4 text-sm">
                          {column.render
                            ? column.render(item)
                            : String(item[column.key as keyof T] || "")}
                        </td>
                      ))}
                      {actions && (
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-2">
                            {actions.map((action, index) => {
                              if (action.hidden?.(item)) return null
                              return (
                                <Button
                                  key={index}
                                  variant={action.variant || "ghost"}
                                  size="sm"
                                  onClick={() => action.onClick(item)}
                                >
                                  {action.icon && (
                                    <action.icon className="size-4" />
                                  )}
                                  {action.label}
                                </Button>
                              )
                            })}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalCount && totalCount > pageSize && (
        <Card>
          <CardContent className="py-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * pageSize + 1} to{" "}
                {Math.min(currentPage * pageSize, totalCount)} of {totalCount}{" "}
                items
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange?.(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPageChange?.(currentPage + 1)}
                  disabled={currentPage * pageSize >= totalCount}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
