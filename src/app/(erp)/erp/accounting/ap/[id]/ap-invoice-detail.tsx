"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowLeft, DollarSign } from "lucide-react";
import { toast } from "sonner";

interface Payment {
  id: string;
  paymentDate: Date;
  amount: number;
  paymentMethod: string | null;
  notes: string | null;
}

interface APInvoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: Date;
  dueDate: Date;
  supplier: {
    code: string;
    name: string;
  };
  totalAmount: number;
  paidAmount: number;
  status: string;
  createdAt: Date;
  payments: Payment[];
}

interface APInvoiceDetailProps {
  invoice: APInvoice;
  hasPaymentPermission: boolean;
}

export function APInvoiceDetail({ invoice, hasPaymentPermission }: APInvoiceDetailProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [notes, setNotes] = useState("");

  const balanceDue = invoice.totalAmount - invoice.paidAmount;

  const handleRecordPayment = async () => {
    const amount = Number(paymentAmount);

    if (!amount || amount <= 0) {
      toast.error("Validation Error", {
        description: "Payment amount must be greater than 0",
      });
      return;
    }

    if (amount > balanceDue) {
      toast.error("Validation Error", {
        description: `Payment amount cannot exceed balance due ($${balanceDue.toFixed(2)})`,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(
        `/api/erp/accounting/ap/${invoice.id}/payment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount,
            paymentDate,
            paymentMethod: paymentMethod || undefined,
            notes: notes || undefined,
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to record payment");
      }

      toast.success("Success", {
        description: "Payment recorded successfully",
      });

      setShowPaymentDialog(false);
      setPaymentAmount("");
      setPaymentMethod("");
      setNotes("");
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
    <>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">
              AP Invoice {invoice.invoiceNumber}
            </h2>
            <p className="text-muted-foreground mt-1">
              {invoice.supplier.code} - {invoice.supplier.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant={
              invoice.status === "PAID"
                ? "default"
                : invoice.status === "OVERDUE"
                ? "destructive"
                : "secondary"
            }
            className="text-sm"
          >
            {invoice.status}
          </Badge>

          {balanceDue > 0 && hasPaymentPermission && (
            <Button onClick={() => setShowPaymentDialog(true)}>
              <DollarSign className="h-4 w-4 mr-2" />
              Record Payment
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Invoice Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="text-muted-foreground">Invoice #:</span>
              <span className="font-medium">{invoice.invoiceNumber}</span>

              <span className="text-muted-foreground">Date:</span>
              <span className="font-medium">
                {new Date(invoice.invoiceDate).toLocaleDateString()}
              </span>

              <span className="text-muted-foreground">Due Date:</span>
              <span className="font-medium">
                {new Date(invoice.dueDate).toLocaleDateString()}
              </span>

              <span className="text-muted-foreground">Supplier:</span>
              <span className="font-medium">
                {invoice.supplier.code} - {invoice.supplier.name}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Amount Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="text-muted-foreground">Total Amount:</span>
              <span className="font-medium">${invoice.totalAmount.toFixed(2)}</span>

              <span className="text-muted-foreground">Paid Amount:</span>
              <span className="font-medium text-green-600">
                ${invoice.paidAmount.toFixed(2)}
              </span>

              <span className="text-muted-foreground">Balance Due:</span>
              <span className="font-bold text-lg">
                ${balanceDue.toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Badge
                variant={
                  invoice.status === "PAID"
                    ? "default"
                    : invoice.status === "OVERDUE"
                    ? "destructive"
                    : "secondary"
                }
                className="text-base px-4 py-2"
              >
                {invoice.status}
              </Badge>
              {invoice.status === "OVERDUE" && (
                <p className="text-xs text-destructive">
                  Invoice is past due date
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          {invoice.payments.length === 0 ? (
            <p className="text-muted-foreground text-sm">No payments recorded yet</p>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-3 font-medium text-sm">Date</th>
                    <th className="text-right p-3 font-medium text-sm">Amount</th>
                    <th className="text-left p-3 font-medium text-sm">Method</th>
                    <th className="text-left p-3 font-medium text-sm">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.payments.map((payment) => (
                    <tr key={payment.id} className="border-t">
                      <td className="p-3 text-sm">
                        {new Date(payment.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-right font-medium">
                        ${payment.amount.toFixed(2)}
                      </td>
                      <td className="p-3 text-sm">
                        {payment.paymentMethod || "-"}
                      </td>
                      <td className="p-3 text-sm text-muted-foreground">
                        {payment.notes || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Record Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              Record a payment for invoice {invoice.invoiceNumber}. Balance due: ${balanceDue.toFixed(2)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="paymentAmount">Payment Amount *</Label>
              <Input
                id="paymentAmount"
                type="number"
                min="0"
                max={balanceDue}
                step="0.01"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentDate">Payment Date *</Label>
              <Input
                id="paymentDate"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentMethod">Payment Method</Label>
              <Input
                id="paymentMethod"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                placeholder="e.g., Check, Bank Transfer, Cash"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Payment notes or description"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowPaymentDialog(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleRecordPayment} disabled={isSubmitting}>
              Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
