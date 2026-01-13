"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Save, Send, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface GRNLine {
  id: string;
  poLineId: string;
  itemId: string;
  sku: string;
  name: string;
  uom: string;
  quantityOrdered: number;
  receivedQuantity: number;
  remainingQuantity: number;
  quantityToReceive: number;
  unitCost: number;
  lotNumber: string;
  expiryDate: string;
  manufactureDate: string;
  locationId: string;
  status: "QUARANTINE" | "APPROVED";
  shelfLifeDays?: number | null;
  minShelfLifeDays?: number | null;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  orderDate: Date;
  supplier: {
    id: string;
    code: string;
    name: string;
  };
  lines: Array<{
    id: string;
    quantity: number;
    receivedQuantity: number;
    remainingQuantity: number;
    unitPrice: number;
    item: {
      id: string;
      sku: string;
      name: string;
      uom: string;
      shelfLifeDays: number | null;
      minShelfLifeDays: number | null;
    };
  }>;
}

interface Warehouse {
  id: string;
  code: string;
  name: string;
  locations: Array<{
    id: string;
    code: string;
    zone: string | null;
    aisle: string | null;
    bin: string | null;
    storageCondition: string | null;
  }>;
}

interface GRNFormProps {
  purchaseOrders: PurchaseOrder[];
  warehouses: Warehouse[];
  organizationId: string;
  userId: string;
  hasQAApprove: boolean;
}

export function GRNForm({
  purchaseOrders,
  warehouses,
  organizationId,
  userId,
  hasQAApprove,
}: GRNFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedPOId, setSelectedPOId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [receiveDate, setReceiveDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<GRNLine[]>([]);

  const selectedPO = purchaseOrders.find((po) => po.id === selectedPOId);
  const selectedWarehouse = warehouses.find((wh) => wh.id === warehouseId);

  const handlePOSelect = (poId: string) => {
    setSelectedPOId(poId);
    const po = purchaseOrders.find((p) => p.id === poId);
    if (po) {
      // Auto-populate lines from PO
      const grnLines: GRNLine[] = po.lines.map((line, index) => ({
        id: String(index + 1),
        poLineId: line.id,
        itemId: line.item.id,
        sku: line.item.sku,
        name: line.item.name,
        uom: line.item.uom,
        quantityOrdered: line.quantity,
        receivedQuantity: line.receivedQuantity,
        remainingQuantity: line.remainingQuantity,
        quantityToReceive: line.remainingQuantity,
        unitCost: line.unitPrice,
        lotNumber: "",
        expiryDate: "",
        manufactureDate: "",
        locationId: "",
        status: "QUARANTINE",
        shelfLifeDays: line.item.shelfLifeDays,
        minShelfLifeDays: line.item.minShelfLifeDays,
      }));
      setLines(grnLines);
    }
  };

  const updateLine = (
    id: string,
    field: keyof GRNLine,
    value: string | number
  ) => {
    setLines(
      lines.map((line) => {
        if (line.id === id) {
          const updated = { ...line, [field]: value };

          // FEFO validation for expiry date
          if (field === "expiryDate" && value) {
            const expiryDate = new Date(String(value));
            const today = new Date();
            const daysUntilExpiry = Math.floor(
              (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
            );

            if (line.minShelfLifeDays && daysUntilExpiry < line.minShelfLifeDays) {
              toast.warning("Shelf Life Warning", {
                description: `Expiry date is less than minimum shelf life (${line.minShelfLifeDays} days). Received: ${daysUntilExpiry} days.`,
              });
            }
          }

          return updated;
        }
        return line;
      })
    );
  };

  const validateForm = () => {
    if (!selectedPOId) {
      toast.error("Validation Error", {
        description: "Please select a purchase order",
      });
      return false;
    }

    if (!warehouseId) {
      toast.error("Validation Error", {
        description: "Please select a warehouse",
      });
      return false;
    }

    if (lines.length === 0) {
      toast.error("Validation Error", {
        description: "No items to receive",
      });
      return false;
    }

    // Validate all lines have required data
    for (const line of lines) {
      if (line.quantityToReceive <= 0) {
        toast.error("Validation Error", {
          description: `Line ${line.name}: Quantity to receive must be greater than 0`,
        });
        return false;
      }

      if (line.quantityToReceive > line.remainingQuantity) {
        toast.error("Validation Error", {
          description: `Line ${line.name}: Cannot receive more than remaining quantity (${line.remainingQuantity})`,
        });
        return false;
      }

      if (!line.lotNumber) {
        toast.error("Validation Error", {
          description: `Line ${line.name}: Lot number is required`,
        });
        return false;
      }

      if (!line.expiryDate) {
        toast.error("Validation Error", {
          description: `Line ${line.name}: Expiry date is required`,
        });
        return false;
      }

      if (!line.locationId) {
        toast.error("Validation Error", {
          description: `Line ${line.name}: Storage location is required`,
        });
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (status: "DRAFT" | "POSTED") => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        purchaseOrderId: selectedPOId,
        warehouseId,
        receiveDate,
        notes: notes || undefined,
        status,
        userId,
        lines: lines.map((line) => ({
          poLineId: line.poLineId,
          itemId: line.itemId,
          quantityReceived: line.quantityToReceive,
          unitCost: line.unitCost,
          locationId: line.locationId,
          status: line.status,
          lot: {
            lotNumber: line.lotNumber,
            expiryDate: line.expiryDate,
            manufactureDate: line.manufactureDate || undefined,
          },
        })),
      };

      const response = await fetch("/api/erp/procurement/grn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create GRN");
      }

      toast.success("Success", {
        description: `GRN ${status === "POSTED" ? "created and posted to inventory" : "saved as draft"}`,
      });

      router.push("/erp/procurement/grn");
      router.refresh();
    } catch (error) {
      toast.error("Error", {
        description: error instanceof Error ? error.message : "An error occurred",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Goods Receipt Note Details</CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Header Section */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="poId">Purchase Order *</Label>
            <Select value={selectedPOId} onValueChange={handlePOSelect}>
              <SelectTrigger>
                <SelectValue placeholder="Select PO" />
              </SelectTrigger>
              <SelectContent>
                {purchaseOrders.map((po) => (
                  <SelectItem key={po.id} value={po.id}>
                    {po.poNumber} - {po.supplier.name} ({po.lines.length} items)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="warehouseId">Warehouse *</Label>
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger>
                <SelectValue placeholder="Select warehouse" />
              </SelectTrigger>
              <SelectContent>
                {warehouses.map((warehouse) => (
                  <SelectItem key={warehouse.id} value={warehouse.id}>
                    {warehouse.code} - {warehouse.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="receiveDate">Receipt Date *</Label>
            <Input
              id="receiveDate"
              type="date"
              value={receiveDate}
              onChange={(e) => setReceiveDate(e.target.value)}
            />
          </div>
        </div>

        {selectedPO && (
          <div className="rounded-lg border bg-muted/50 p-4">
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Supplier:</span>
                <span className="font-medium">
                  {selectedPO.supplier.code} - {selectedPO.supplier.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">PO Date:</span>
                <span className="font-medium">
                  {new Date(selectedPO.orderDate).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Line Items Section */}
        {lines.length > 0 && (
          <div className="space-y-4">
            <Label className="text-base font-semibold">Receipt Lines</Label>

            <div className="space-y-4">
              {lines.map((line) => (
                <Card key={line.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base">
                          {line.sku} - {line.name}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          Ordered: {line.quantityOrdered} {line.uom} | Received:{" "}
                          {line.receivedQuantity} {line.uom} | Remaining:{" "}
                          {line.remainingQuantity} {line.uom}
                        </p>
                      </div>
                      <Badge
                        variant={line.status === "APPROVED" ? "default" : "secondary"}
                      >
                        {line.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-2">
                      <Label>Quantity to Receive *</Label>
                      <Input
                        type="number"
                        min="0"
                        max={line.remainingQuantity}
                        value={line.quantityToReceive || ""}
                        onChange={(e) =>
                          updateLine(line.id, "quantityToReceive", Number(e.target.value))
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Lot Number *</Label>
                      <Input
                        value={line.lotNumber}
                        onChange={(e) =>
                          updateLine(line.id, "lotNumber", e.target.value)
                        }
                        placeholder="Enter lot/batch number"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Expiry Date *</Label>
                      <Input
                        type="date"
                        value={line.expiryDate}
                        onChange={(e) =>
                          updateLine(line.id, "expiryDate", e.target.value)
                        }
                      />
                      {line.minShelfLifeDays && (
                        <p className="text-xs text-muted-foreground">
                          Min shelf life: {line.minShelfLifeDays} days
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Manufacture Date</Label>
                      <Input
                        type="date"
                        value={line.manufactureDate}
                        onChange={(e) =>
                          updateLine(line.id, "manufactureDate", e.target.value)
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Storage Location *</Label>
                      <Select
                        value={line.locationId}
                        onValueChange={(value) =>
                          updateLine(line.id, "locationId", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                        <SelectContent>
                          {selectedWarehouse?.locations.map((location) => (
                            <SelectItem key={location.id} value={location.id}>
                              {location.code}
                              {location.zone && ` - Zone ${location.zone}`}
                              {location.storageCondition &&
                                ` [${location.storageCondition}]`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {hasQAApprove && (
                      <div className="space-y-2">
                        <Label>QA Status</Label>
                        <Select
                          value={line.status}
                          onValueChange={(value: "QUARANTINE" | "APPROVED") =>
                            updateLine(line.id, "status", value)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="QUARANTINE">
                              <div className="flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                                Quarantine
                              </div>
                            </SelectItem>
                            <SelectItem value="APPROVED">
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                                Approved
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Notes Section */}
        {lines.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="notes">Receipt Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enter any notes about this receipt..."
              rows={3}
            />
          </div>
        )}

        {/* Action Buttons */}
        {lines.length > 0 && (
          <div className="flex items-center justify-between pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isSubmitting}
            >
              Cancel
            </Button>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleSubmit("DRAFT")}
                disabled={isSubmitting}
              >
                <Save className="h-4 w-4 mr-2" />
                Save as Draft
              </Button>

              <Button
                type="button"
                onClick={() => handleSubmit("POSTED")}
                disabled={isSubmitting}
              >
                <Send className="h-4 w-4 mr-2" />
                Post to Inventory
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
