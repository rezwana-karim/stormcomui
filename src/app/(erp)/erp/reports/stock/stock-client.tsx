/**
 * Stock Balance Report Client Component
 */

"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { IconSearch, IconPackage, IconCurrencyDollar } from "@tabler/icons-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface StockBalanceData {
  itemId: string;
  itemCode: string;
  itemName: string;
  category: string | null;
  unitOfMeasure: string | null;
  unitCost: number | null;
  totalQuantity: number;
  warehouses: Array<{
    code: string;
    name: string;
    quantity: number;
  }>;
  earliestExpiry: Date | null;
  totalValue: number;
}

interface StockBalanceClientProps {
  data: StockBalanceData[];
}

// Days threshold for "expiring soon" warning (90 days)
const EXPIRY_DAYS_THRESHOLD = 90;
const EXPIRY_MS_THRESHOLD = EXPIRY_DAYS_THRESHOLD * 24 * 60 * 60 * 1000;

// Helper function to check if an item is expiring soon
function isDateExpiringSoon(expiryDate: Date | string | null, thresholdMs: number): boolean {
  if (!expiryDate) return false;
  const expiry = new Date(expiryDate);
  const threshold = new Date();
  threshold.setTime(threshold.getTime() + thresholdMs);
  return expiry <= threshold;
}

export function StockBalanceClient({ data }: StockBalanceClientProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredData = data.filter(
    (item) =>
      item.itemCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.category && item.category.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalItems = filteredData.length;
  const totalQuantity = filteredData.reduce((sum, item) => sum + item.totalQuantity, 0);
  const totalValue = filteredData.reduce((sum, item) => sum + item.totalValue, 0);

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <IconPackage className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalItems}</div>
            <p className="text-xs text-muted-foreground">Unique items in stock</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Quantity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalQuantity.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total units on hand</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <IconCurrencyDollar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">Inventory value at cost</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by item code, name, or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item Code</TableHead>
                  <TableHead>Item Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Total Qty</TableHead>
                  <TableHead>Warehouses</TableHead>
                  <TableHead>Earliest Expiry</TableHead>
                  <TableHead className="text-right">Total Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No stock found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((item) => {
                    const isExpiringSoon = isDateExpiringSoon(
                      item.earliestExpiry,
                      EXPIRY_MS_THRESHOLD
                    );

                    return (
                      <TableRow key={item.itemId}>
                        <TableCell className="font-mono">{item.itemCode}</TableCell>
                        <TableCell className="font-medium">{item.itemName}</TableCell>
                        <TableCell>
                          {item.category ? (
                            <Badge variant="secondary">{item.category}</Badge>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {item.totalQuantity.toLocaleString()}{" "}
                          {item.unitOfMeasure || "units"}
                        </TableCell>
                        <TableCell>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="cursor-help">
                                  <Badge variant="outline">
                                    {item.warehouses.length} warehouse
                                    {item.warehouses.length !== 1 ? "s" : ""}
                                  </Badge>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="max-w-sm">
                                <div className="space-y-1">
                                  {item.warehouses.map((wh) => (
                                    <div key={wh.code} className="flex justify-between gap-4">
                                      <span className="font-medium">{wh.name}:</span>
                                      <span>{wh.quantity.toLocaleString()}</span>
                                    </div>
                                  ))}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </TableCell>
                        <TableCell>
                          {item.earliestExpiry ? (
                            <Badge variant={isExpiringSoon ? "destructive" : "default"}>
                              {new Date(item.earliestExpiry).toLocaleDateString()}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">N/A</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {item.unitCost ? (
                            <span className="font-mono">
                              ${item.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
