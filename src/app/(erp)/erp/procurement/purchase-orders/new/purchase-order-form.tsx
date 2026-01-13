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
import { Plus, Trash2, Save, Send } from "lucide-react";
import { toast } from "sonner";

interface POLine {
  id: string;
  itemId: string;
  sku?: string;
  name?: string;
  uom?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface Supplier {
  id: string;
  name: string;
  code: string;
  contactInfo: string | null;
}

interface Item {
  id: string;
  sku: string;
  name: string;
  uom: string;
  standardCost: number | null;
  dosageForm: string | null;
}

interface Warehouse {
  id: string;
  code: string;
  name: string;
}

interface PurchaseOrderFormProps {
  suppliers: Supplier[];
  items: Item[];
  warehouses: Warehouse[];
  organizationId: string;
}

export function PurchaseOrderForm({
  suppliers,
  items,
  warehouses,
  organizationId,
}: PurchaseOrderFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    supplierId: "",
    warehouseId: "",
    expectedDeliveryDate: "",
    termsAndConditions: "",
    notes: "",
  });

  const [lines, setLines] = useState<POLine[]>([
    {
      id: "1",
      itemId: "",
      quantity: 0,
      unitPrice: 0,
      lineTotal: 0,
    },
  ]);

  // Calculate totals
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0);

  const addLine = () => {
    const newId = String(lines.length + 1);
    setLines([
      ...lines,
      { id: newId, itemId: "", quantity: 0, unitPrice: 0, lineTotal: 0 },
    ]);
  };

  const removeLine = (id: string) => {
    if (lines.length > 1) {
      setLines(lines.filter((line) => line.id !== id));
    }
  };

  const updateLine = (id: string, field: keyof POLine, value: string | number) => {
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
                sku: selectedItem.sku,
                name: selectedItem.name,
                uom: selectedItem.uom,
                unitPrice: selectedItem.standardCost || 0,
              };
              updatedLine.lineTotal =
                updatedLine.quantity * updatedLine.unitPrice;
            }
          } else if (field === "quantity" || field === "unitPrice") {
            updatedLine = { ...updatedLine, [field]: Number(value) };
            updatedLine.lineTotal = updatedLine.quantity * updatedLine.unitPrice;
          } else {
            updatedLine = { ...updatedLine, [field]: value };
          }

          return updatedLine;
        }
        return line;
      })
    );
  };

  const handleSubmit = async (status: "DRAFT" | "APPROVED") => {
    // Validation
    if (!formData.supplierId) {
      toast.error("Validation Error", {
        description: "Please select a supplier",
      });
      return;
    }

    if (!formData.warehouseId) {
      toast.error("Validation Error", {
        description: "Please select a delivery warehouse",
      });
      return;
    }

    if (lines.length === 0 || lines.some((line) => !line.itemId || line.quantity <= 0)) {
      toast.error("Validation Error", {
        description: "All lines must have an item and positive quantity",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        supplierId: formData.supplierId,
        warehouseId: formData.warehouseId,
        expectedDeliveryDate: formData.expectedDeliveryDate || undefined,
        termsAndConditions: formData.termsAndConditions || undefined,
        notes: formData.notes || undefined,
        status,
        lines: lines.map((line) => ({
          itemId: line.itemId,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
        })),
      };

      const response = await fetch("/api/erp/procurement/purchase-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create purchase order");
      }

      toast.success("Success", {
        description: `Purchase order ${status === "APPROVED" ? "created and approved" : "saved as draft"}`,
      });

      router.push("/erp/procurement/purchase-orders");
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
        <CardTitle>Purchase Order Details</CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Header Section */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="supplierId">Supplier *</Label>
            <Select
              value={formData.supplierId}
              onValueChange={(value) =>
                setFormData({ ...formData, supplierId: value })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select supplier" />
              </SelectTrigger>
              <SelectContent>
                {suppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.code} - {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="warehouseId">Delivery Warehouse *</Label>
            <Select
              value={formData.warehouseId}
              onValueChange={(value) =>
                setFormData({ ...formData, warehouseId: value })
              }
            >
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
            <Label htmlFor="expectedDeliveryDate">Expected Delivery Date</Label>
            <Input
              id="expectedDeliveryDate"
              type="date"
              value={formData.expectedDeliveryDate}
              onChange={(e) =>
                setFormData({ ...formData, expectedDeliveryDate: e.target.value })
              }
            />
          </div>
        </div>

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
                    <th className="text-left p-2 font-medium text-sm">Item</th>
                    <th className="text-left p-2 font-medium text-sm">Unit</th>
                    <th className="text-right p-2 font-medium text-sm">Quantity</th>
                    <th className="text-right p-2 font-medium text-sm">Unit Price</th>
                    <th className="text-right p-2 font-medium text-sm">Line Total</th>
                    <th className="text-center p-2 font-medium text-sm w-16">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, index) => (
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
                                {item.dosageForm && ` [${item.dosageForm}]`}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-2 text-sm text-muted-foreground">
                        {line.uom || "-"}
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={line.quantity || ""}
                          onChange={(e) =>
                            updateLine(line.id, "quantity", e.target.value)
                          }
                          className="text-right"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.unitPrice || ""}
                          onChange={(e) =>
                            updateLine(line.id, "unitPrice", e.target.value)
                          }
                          className="text-right"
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
                    <td colSpan={2} className="p-2 text-right font-semibold">
                      Total:
                    </td>
                    <td className="p-2 text-right font-semibold">
                      {totalQuantity}
                    </td>
                    <td colSpan={2} className="p-2 text-right font-semibold text-lg">
                      ${subtotal.toFixed(2)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* Additional Details */}
        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="termsAndConditions">Terms & Conditions</Label>
            <Textarea
              id="termsAndConditions"
              value={formData.termsAndConditions}
              onChange={(e) =>
                setFormData({ ...formData, termsAndConditions: e.target.value })
              }
              placeholder="Enter terms and conditions..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Internal Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              placeholder="Internal notes (not visible to supplier)..."
              rows={2}
            />
          </div>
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
              onClick={() => handleSubmit("APPROVED")}
              disabled={isSubmitting}
            >
              <Send className="h-4 w-4 mr-2" />
              Create & Approve
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
