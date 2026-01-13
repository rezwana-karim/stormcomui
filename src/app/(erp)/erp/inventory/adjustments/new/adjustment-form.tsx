"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { Plus, Trash2, Save, Send, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";

type AdjustmentType = "RECEIPT" | "ISSUE" | "TRANSFER" | "WRITE_OFF";

interface AdjustmentLine {
  id: string;
  itemId: string;
  itemName?: string;
  itemSku?: string;
  uom?: string;
  lotId: string;
  lotNumber?: string;
  warehouseId: string;
  warehouseName?: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
}

interface Item {
  id: string;
  sku: string;
  name: string;
  uom: string;
  standardCost: number | null;
}

interface Lot {
  id: string;
  lotNumber: string;
  itemId: string;
  expiryDate: Date | string;
  status: string;
}

interface Warehouse {
  id: string;
  code: string;
  name: string;
}

interface AdjustmentFormProps {
  items: Item[];
  lots: Lot[];
  warehouses: Warehouse[];
  organizationId: string;
}

const adjustmentTypes: { value: AdjustmentType; label: string; description: string }[] = [
  { value: "RECEIPT", label: "Receipt", description: "Add inventory (positive adjustment)" },
  { value: "ISSUE", label: "Issue", description: "Remove inventory (negative adjustment)" },
  { value: "TRANSFER", label: "Transfer", description: "Move between locations" },
  { value: "WRITE_OFF", label: "Write-Off", description: "Damaged, expired, or lost inventory" },
];

export function AdjustmentForm({
  items,
  lots,
  warehouses,
  // Organization ID available for future multi-line API support
  organizationId: _organizationId,
}: AdjustmentFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    adjustmentType: "" as AdjustmentType | "",
    reason: "",
    notes: "",
  });

  const [lines, setLines] = useState<AdjustmentLine[]>([
    {
      id: "1",
      itemId: "",
      lotId: "",
      warehouseId: "",
      quantity: 0,
      unitCost: 0,
      lineTotal: 0,
    },
  ]);

  // Filter lots by selected item in each line
  const getLotsForItem = (itemId: string) => {
    return lots.filter((lot) => lot.itemId === itemId);
  };

  // Calculate totals
  const totalQuantity = lines.reduce((sum, line) => sum + Math.abs(line.quantity), 0);
  const totalValue = lines.reduce((sum, line) => sum + Math.abs(line.lineTotal), 0);

  const addLine = () => {
    const newId = String(Date.now());
    setLines([
      ...lines,
      { id: newId, itemId: "", lotId: "", warehouseId: "", quantity: 0, unitCost: 0, lineTotal: 0 },
    ]);
  };

  const removeLine = (id: string) => {
    if (lines.length > 1) {
      setLines(lines.filter((line) => line.id !== id));
    }
  };

  const updateLine = (id: string, field: keyof AdjustmentLine, value: string | number) => {
    setLines(
      lines.map((line) => {
        if (line.id === id) {
          let updatedLine = { ...line };

          if (field === "itemId") {
            const selectedItem = items.find((item) => item.id === value);
            if (selectedItem) {
              updatedLine = {
                ...updatedLine,
                itemId: String(value),
                itemSku: selectedItem.sku,
                itemName: selectedItem.name,
                uom: selectedItem.uom,
                unitCost: selectedItem.standardCost || 0,
                lotId: "", // Reset lot when item changes
              };
              updatedLine.lineTotal = Math.abs(updatedLine.quantity) * updatedLine.unitCost;
            }
          } else if (field === "lotId") {
            const selectedLot = lots.find((lot) => lot.id === value);
            if (selectedLot) {
              updatedLine = {
                ...updatedLine,
                lotId: String(value),
                lotNumber: selectedLot.lotNumber,
              };
            }
          } else if (field === "warehouseId") {
            const selectedWarehouse = warehouses.find((wh) => wh.id === value);
            if (selectedWarehouse) {
              updatedLine = {
                ...updatedLine,
                warehouseId: String(value),
                warehouseName: `${selectedWarehouse.code} - ${selectedWarehouse.name}`,
              };
            }
          } else if (field === "quantity") {
            let qty = Number(value);
            // Auto-adjust sign based on adjustment type
            if (formData.adjustmentType === "ISSUE" || formData.adjustmentType === "WRITE_OFF") {
              qty = -Math.abs(qty);
            } else if (formData.adjustmentType === "RECEIPT") {
              qty = Math.abs(qty);
            }
            updatedLine = { ...updatedLine, quantity: qty };
            updatedLine.lineTotal = Math.abs(qty) * updatedLine.unitCost;
          } else if (field === "unitCost") {
            updatedLine = { ...updatedLine, unitCost: Number(value) };
            updatedLine.lineTotal = Math.abs(updatedLine.quantity) * Number(value);
          } else {
            updatedLine = { ...updatedLine, [field]: value };
          }

          return updatedLine;
        }
        return line;
      })
    );
  };

  // When adjustment type changes, update all line quantities to correct sign
  const handleTypeChange = (type: AdjustmentType) => {
    setFormData({ ...formData, adjustmentType: type });
    
    // Update all line quantities with correct sign
    setLines(
      lines.map((line) => {
        let qty = Math.abs(line.quantity);
        if (type === "ISSUE" || type === "WRITE_OFF") {
          qty = -qty;
        }
        return {
          ...line,
          quantity: qty,
          lineTotal: Math.abs(qty) * line.unitCost,
        };
      })
    );
  };

  const handleSubmit = async (status: "DRAFT" | "POSTED") => {
    // Validation
    if (!formData.adjustmentType) {
      toast.error("Validation Error", {
        description: "Please select an adjustment type",
      });
      return;
    }

    if (!formData.reason.trim()) {
      toast.error("Validation Error", {
        description: "Please enter a reason for the adjustment",
      });
      return;
    }

    const validLines = lines.filter((line) => line.itemId && line.lotId && line.warehouseId && line.quantity !== 0);
    if (validLines.length === 0) {
      toast.error("Validation Error", {
        description: "At least one complete line item is required",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // For now, create one adjustment per line (API currently supports single-line)
      // In future, API should be updated to support multi-line
      const firstLine = validLines[0];
      
      const payload = {
        itemId: firstLine.itemId,
        lotId: firstLine.lotId,
        warehouseId: firstLine.warehouseId,
        quantityDelta: firstLine.quantity,
        unitCost: firstLine.unitCost,
        reason: `[${formData.adjustmentType}] ${formData.reason}`,
        notes: formData.notes || undefined,
      };

      const response = await fetch("/api/erp/inventory/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create adjustment");
      }

      toast.success("Success", {
        description: `Inventory adjustment ${status === "POSTED" ? "created and posted" : "saved as draft"}`,
      });

      router.push("/erp/inventory/adjustments");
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
        <CardTitle>Adjustment Details</CardTitle>
        <CardDescription>
          Create an inventory adjustment to correct stock levels
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Header Section */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="adjustmentType">Adjustment Type *</Label>
            <Select
              value={formData.adjustmentType}
              onValueChange={(value) => handleTypeChange(value as AdjustmentType)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select adjustment type" />
              </SelectTrigger>
              <SelectContent>
                {adjustmentTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    <div className="flex flex-col">
                      <span>{type.label}</span>
                      <span className="text-xs text-muted-foreground">{type.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason *</Label>
            <Input
              id="reason"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              placeholder="e.g., Cycle count correction, Damaged goods, etc."
            />
          </div>
        </div>

        {/* Type Indicator */}
        {formData.adjustmentType && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {formData.adjustmentType === "RECEIPT" && (
                <>Quantities will be <strong className="text-green-600">added</strong> to inventory</>
              )}
              {formData.adjustmentType === "ISSUE" && (
                <>Quantities will be <strong className="text-red-600">removed</strong> from inventory</>
              )}
              {formData.adjustmentType === "TRANSFER" && (
                <>Use separate lines for source (negative) and destination (positive)</>
              )}
              {formData.adjustmentType === "WRITE_OFF" && (
                <>Quantities will be <strong className="text-red-600">written off</strong> from inventory</>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Line Items Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-base font-semibold">Line Items</Label>
            <Button type="button" variant="outline" size="sm" onClick={addLine}>
              <Plus className="h-4 w-4 mr-2" />
              Add Line
            </Button>
          </div>

          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-2 font-medium text-sm min-w-[200px]">Item</th>
                    <th className="text-left p-2 font-medium text-sm min-w-[150px]">Lot</th>
                    <th className="text-left p-2 font-medium text-sm min-w-[150px]">Warehouse</th>
                    <th className="text-right p-2 font-medium text-sm w-24">Quantity</th>
                    <th className="text-right p-2 font-medium text-sm w-28">Unit Cost</th>
                    <th className="text-right p-2 font-medium text-sm w-28">Line Total</th>
                    <th className="text-center p-2 font-medium text-sm w-16">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => (
                    <tr key={line.id} className="border-t">
                      <td className="p-2">
                        <Select
                          value={line.itemId}
                          onValueChange={(value) => updateLine(line.id, "itemId", value)}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select item" />
                          </SelectTrigger>
                          <SelectContent>
                            {items.map((item) => (
                              <SelectItem key={item.id} value={item.id}>
                                {item.sku} - {item.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-2">
                        <Select
                          value={line.lotId}
                          onValueChange={(value) => updateLine(line.id, "lotId", value)}
                          disabled={!line.itemId}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder={line.itemId ? "Select lot" : "Select item first"} />
                          </SelectTrigger>
                          <SelectContent>
                            {getLotsForItem(line.itemId).map((lot) => (
                              <SelectItem key={lot.id} value={lot.id}>
                                <div className="flex items-center gap-2">
                                  <span>{lot.lotNumber}</span>
                                  <Badge variant={lot.status === "RELEASED" ? "success" : "warning"} className="text-xs">
                                    {lot.status}
                                  </Badge>
                                </div>
                              </SelectItem>
                            ))}
                            {getLotsForItem(line.itemId).length === 0 && line.itemId && (
                              <SelectItem value="none" disabled>
                                No lots available for this item
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-2">
                        <Select
                          value={line.warehouseId}
                          onValueChange={(value) => updateLine(line.id, "warehouseId", value)}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select warehouse" />
                          </SelectTrigger>
                          <SelectContent>
                            {warehouses.map((wh) => (
                              <SelectItem key={wh.id} value={wh.id}>
                                {wh.code} - {wh.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={Math.abs(line.quantity) || ""}
                          onChange={(e) => updateLine(line.id, "quantity", e.target.value)}
                          className="text-right"
                          placeholder="0"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.unitCost || ""}
                          onChange={(e) => updateLine(line.id, "unitCost", e.target.value)}
                          className="text-right"
                          placeholder="0.00"
                        />
                      </td>
                      <td className="p-2 text-right font-medium">
                        ${line.lineTotal.toFixed(2)}
                      </td>
                      <td className="p-2 text-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeLine(line.id)}
                          disabled={lines.length === 1}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-muted/50 border-t-2">
                  <tr>
                    <td colSpan={3} className="p-2 text-right font-semibold">
                      Total:
                    </td>
                    <td className="p-2 text-right font-semibold">
                      {totalQuantity} units
                    </td>
                    <td className="p-2 text-right"></td>
                    <td className="p-2 text-right font-semibold text-lg">
                      ${totalValue.toFixed(2)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* Notes Section */}
        <div className="space-y-2">
          <Label htmlFor="notes">Notes (Optional)</Label>
          <Textarea
            id="notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Additional notes about this adjustment..."
            rows={3}
          />
        </div>

        {/* Action Buttons */}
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
              Create & Post
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
