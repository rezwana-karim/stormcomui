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
import { Plus, Trash2, Save, Send } from "lucide-react";
import { toast } from "sonner";

interface SOLine {
  id: string;
  itemId: string;
  sku?: string;
  name?: string;
  uom?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
}

interface Item {
  id: string;
  sku: string;
  name: string;
  uom: string;
  standardCost: number | null;
  dosageForm: string | null;
}

interface SalesOrderFormProps {
  customers: Customer[];
  items: Item[];
  organizationId: string;
}

export function SalesOrderForm({
  customers,
  items,
}: SalesOrderFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get today's date in YYYY-MM-DD format
  const today = new Date().toISOString().split("T")[0];

  const [formData, setFormData] = useState({
    customerId: "",
    customerName: "",
    orderDate: today,
    requestedDate: "",
    minShelfLifeDays: "",
    notes: "",
  });

  const [lines, setLines] = useState<SOLine[]>([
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

  // Get selected customer name for display
  const selectedCustomer = customers.find((c) => c.id === formData.customerId);

  const addLine = () => {
    const newId = String(Date.now());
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

  const updateLine = (id: string, field: keyof SOLine, value: string | number) => {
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

  const handleCustomerChange = (customerId: string) => {
    const customer = customers.find((c) => c.id === customerId);
    setFormData({
      ...formData,
      customerId,
      customerName: customer
        ? `${customer.firstName} ${customer.lastName}`.trim()
        : formData.customerName,
    });
  };

  const handleSubmit = async (status: "DRAFT" | "CONFIRMED") => {
    // Validation - either customer selected or manual customer name
    const finalCustomerName =
      formData.customerName ||
      (selectedCustomer
        ? `${selectedCustomer.firstName} ${selectedCustomer.lastName}`.trim()
        : "");

    if (!finalCustomerName) {
      toast.error("Validation Error", {
        description: "Please select a customer or enter a customer name",
      });
      return;
    }

    if (!formData.requestedDate) {
      toast.error("Validation Error", {
        description: "Please enter a requested delivery date",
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
      // Convert dates to ISO strings for the API
      const orderDateISO = new Date(formData.orderDate).toISOString();
      const requestedDateISO = new Date(formData.requestedDate).toISOString();

      const payload = {
        customerId: formData.customerId || undefined,
        customerName: finalCustomerName,
        orderDate: orderDateISO,
        requestedDate: requestedDateISO,
        minShelfLifeDays: formData.minShelfLifeDays
          ? parseInt(formData.minShelfLifeDays)
          : undefined,
        notes: formData.notes || undefined,
        status,
        lines: lines.map((line) => ({
          itemId: line.itemId,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
        })),
      };

      const response = await fetch("/api/erp/sales/sales-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create sales order");
      }

      toast.success("Success", {
        description: `Sales order ${status === "CONFIRMED" ? "created and confirmed" : "saved as draft"}`,
      });

      router.push("/erp/sales/sales-orders");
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
        <CardTitle>Sales Order Details</CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Header Section */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="customerId">Customer</Label>
            <Select
              value={formData.customerId}
              onValueChange={handleCustomerChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select customer (or enter name below)" />
              </SelectTrigger>
              <SelectContent>
                {customers.map((customer) => (
                  <SelectItem key={customer.id} value={customer.id}>
                    {customer.firstName} {customer.lastName} ({customer.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="customerName">Customer Name *</Label>
            <Input
              id="customerName"
              value={formData.customerName}
              onChange={(e) =>
                setFormData({ ...formData, customerName: e.target.value })
              }
              placeholder="Enter customer name (auto-filled if customer selected)"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="orderDate">Order Date *</Label>
            <Input
              id="orderDate"
              type="date"
              value={formData.orderDate}
              onChange={(e) =>
                setFormData({ ...formData, orderDate: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="requestedDate">Requested Delivery Date *</Label>
            <Input
              id="requestedDate"
              type="date"
              value={formData.requestedDate}
              onChange={(e) =>
                setFormData({ ...formData, requestedDate: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="minShelfLifeDays">Min Shelf Life (Days)</Label>
            <Input
              id="minShelfLifeDays"
              type="number"
              min="0"
              value={formData.minShelfLifeDays}
              onChange={(e) =>
                setFormData({ ...formData, minShelfLifeDays: e.target.value })
              }
              placeholder="Minimum remaining shelf life required"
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
        <div className="space-y-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea
            id="notes"
            value={formData.notes}
            onChange={(e) =>
              setFormData({ ...formData, notes: e.target.value })
            }
            placeholder="Additional notes or special instructions..."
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
              onClick={() => handleSubmit("CONFIRMED")}
              disabled={isSubmitting}
            >
              <Send className="h-4 w-4 mr-2" />
              Create & Confirm
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
