/**
 * Quarantine Report Client Component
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
import { IconSearch, IconAlertTriangle } from "@tabler/icons-react";

interface QuarantineData {
  id: string;
  lotNumber: string;
  itemCode: string;
  itemName: string;
  itemCategory: string | null;
  warehouseCode: string;
  warehouseName: string;
  quantity: number;
  unitOfMeasure: string | null;
  expiryDate: Date | null;
  daysInQuarantine: number;
  qaStatus: string;
  createdAt: Date;
  notes: string;
}

interface QuarantineReportClientProps {
  data: QuarantineData[];
}

export function QuarantineReportClient({ data }: QuarantineReportClientProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredData = data.filter(
    (item) =>
      item.lotNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.itemCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.warehouseName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalQuantity = filteredData.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Lots</CardTitle>
            <IconAlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredData.length}</div>
            <p className="text-xs text-muted-foreground">
              In quarantine status
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Quantity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalQuantity.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Units in quarantine
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Days</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {filteredData.length > 0
                ? Math.round(
                    filteredData.reduce((sum, item) => sum + item.daysInQuarantine, 0) /
                      filteredData.length
                  )
                : 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Average days in quarantine
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by lot, item, or warehouse..."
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
                  <TableHead>Lot Number</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Days in Quarantine</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No quarantined lots found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.lotNumber}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{item.itemName}</div>
                          <div className="text-sm text-muted-foreground">
                            {item.itemCode}
                            {item.itemCategory && ` • ${item.itemCategory}`}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{item.warehouseName}</div>
                          <div className="text-sm text-muted-foreground">
                            {item.warehouseCode}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {item.quantity.toLocaleString()}{" "}
                        {item.unitOfMeasure || "units"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.daysInQuarantine > 30
                              ? "destructive"
                              : item.daysInQuarantine > 14
                              ? "default"
                              : "secondary"
                          }
                        >
                          {item.daysInQuarantine} days
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {item.expiryDate
                          ? new Date(item.expiryDate).toLocaleDateString()
                          : "N/A"}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {item.notes}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
