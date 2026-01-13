"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { IconEye, IconCash, IconReceipt } from "@tabler/icons-react";
import { toast } from "sonner";

import {
  ListPage,
  type ListPageColumn,
  type ListPageAction,
} from "../../components/patterns/list-page";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ARInvoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  invoiceDate: string | Date;
  dueDate: string | Date;
  totalAmount: number;
  paidAmount: number;
  status: string;
  shipment?: {
    id: string;
    shipmentNumber: string;
    salesOrder?: {
      id: string;
      soNumber: string;
    };
  } | null;
}

type PaymentStatus = "UNPAID" | "PARTIAL" | "PAID";

function getPaymentStatus(invoice: ARInvoice): PaymentStatus {
  if (invoice.paidAmount >= invoice.totalAmount) return "PAID";
  if (invoice.paidAmount > 0) return "PARTIAL";
  return "UNPAID";
}

function getDaysOverdue(dueDate: string | Date): number {
  const due = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  const diff = Math.floor(
    (today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diff > 0 ? diff : 0;
}

export default function ARListClient({
  initialData,
}: {
  initialData: ARInvoice[];
}) {
  const router = useRouter();
  const [data, setData] = React.useState<ARInvoice[]>(initialData);
  const [loading, setLoading] = React.useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = React.useState(false);
  const [selectedInvoice, setSelectedInvoice] = React.useState<ARInvoice | null>(
    null
  );
  const [paymentAmount, setPaymentAmount] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchInvoices = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/erp/accounting/ar");
      if (!res.ok) throw new Error("Failed to fetch AR invoices");
      const result = await res.json();
      setData(result.data || []);
    } catch (error) {
      toast.error("Failed to load AR invoices");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRecordPayment = (invoice: ARInvoice) => {
    setSelectedInvoice(invoice);
    const outstandingAmount = invoice.totalAmount - invoice.paidAmount;
    setPaymentAmount(outstandingAmount.toFixed(2));
    setPaymentDialogOpen(true);
  };

  const submitPayment = async () => {
    if (!selectedInvoice) return;

    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid payment amount");
      return;
    }

    const outstanding = selectedInvoice.totalAmount - selectedInvoice.paidAmount;
    if (amount > outstanding) {
      toast.error(`Amount cannot exceed outstanding balance of $${outstanding.toFixed(2)}`);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `/api/erp/accounting/ar/${selectedInvoice.id}/payment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to record payment");
      }

      toast.success("Payment recorded successfully");
      setPaymentDialogOpen(false);
      setSelectedInvoice(null);
      setPaymentAmount("");
      await fetchInvoices();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to record payment"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ListPageColumn<ARInvoice>[] = [
    {
      key: "invoiceNumber",
      label: "Invoice #",
      sortable: true,
      render: (invoice) => (
        <button
          onClick={() => router.push(`/erp/accounting/ar/${invoice.id}`)}
          className="font-medium text-primary hover:underline"
        >
          {invoice.invoiceNumber}
        </button>
      ),
    },
    {
      key: "soNumber",
      label: "SO Number",
      render: (invoice) => {
        if (invoice.shipment?.salesOrder) {
          return (
            <button
              onClick={() =>
                router.push(
                  `/erp/sales/sales-orders/${invoice.shipment?.salesOrder?.id}`
                )
              }
              className="text-sm text-muted-foreground hover:text-primary hover:underline"
            >
              {invoice.shipment.salesOrder.soNumber}
            </button>
          );
        }
        return <span className="text-sm text-muted-foreground">—</span>;
      },
    },
    {
      key: "customerName",
      label: "Customer",
      sortable: true,
      render: (invoice) => (
        <div className="font-medium">{invoice.customerName}</div>
      ),
    },
    {
      key: "invoiceDate",
      label: "Invoice Date",
      sortable: true,
      render: (invoice) => new Date(invoice.invoiceDate).toLocaleDateString(),
    },
    {
      key: "dueDate",
      label: "Due Date",
      sortable: true,
      render: (invoice) => {
        const daysOverdue = getDaysOverdue(invoice.dueDate);
        const paymentStatus = getPaymentStatus(invoice);
        const isOverdue = daysOverdue > 0 && paymentStatus !== "PAID";

        return (
          <span
            className={
              isOverdue ? "font-medium text-destructive" : ""
            }
          >
            {new Date(invoice.dueDate).toLocaleDateString()}
          </span>
        );
      },
    },
    {
      key: "totalAmount",
      label: "Amount",
      sortable: true,
      render: (invoice) => (
        <div>
          <div className="font-medium">${invoice.totalAmount.toFixed(2)}</div>
          {invoice.paidAmount > 0 && invoice.paidAmount < invoice.totalAmount && (
            <div className="text-xs text-muted-foreground">
              Paid: ${invoice.paidAmount.toFixed(2)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (invoice) => {
        const paymentStatus = getPaymentStatus(invoice);
        const statusColors: Record<
          PaymentStatus,
          "default" | "secondary" | "destructive" | "outline" | "success" | "warning"
        > = {
          UNPAID: "destructive",
          PARTIAL: "warning",
          PAID: "success",
        };
        return (
          <Badge variant={statusColors[paymentStatus]}>{paymentStatus}</Badge>
        );
      },
    },
    {
      key: "daysOverdue",
      label: "Days Overdue",
      render: (invoice) => {
        const daysOverdue = getDaysOverdue(invoice.dueDate);
        const paymentStatus = getPaymentStatus(invoice);

        if (paymentStatus === "PAID") {
          return <span className="text-muted-foreground">—</span>;
        }

        if (daysOverdue > 0) {
          return (
            <Badge variant="destructive" className="font-medium">
              {daysOverdue} days
            </Badge>
          );
        }

        return <span className="text-muted-foreground">—</span>;
      },
    },
  ];

  const actions: ListPageAction<ARInvoice>[] = [
    {
      label: "View Invoice",
      icon: IconEye,
      onClick: (invoice) => router.push(`/erp/accounting/ar/${invoice.id}`),
      variant: "ghost",
    },
    {
      label: "Record Payment",
      icon: IconCash,
      onClick: handleRecordPayment,
      variant: "default",
      hidden: (invoice) => getPaymentStatus(invoice) === "PAID",
    },
  ];

  const filters = [
    {
      key: "status",
      label: "Status",
      type: "select" as const,
      options: [
        { label: "All", value: "" },
        { label: "Unpaid", value: "unpaid" },
        { label: "Partial", value: "partial" },
        { label: "Paid", value: "paid" },
        { label: "Overdue", value: "overdue" },
      ],
    },
  ];

  // Filter data based on selected filters
  const [statusFilter, setStatusFilter] = React.useState("");

  const filteredData = React.useMemo(() => {
    if (!statusFilter) return data;

    return data.filter((invoice) => {
      const paymentStatus = getPaymentStatus(invoice);
      const daysOverdue = getDaysOverdue(invoice.dueDate);

      switch (statusFilter) {
        case "unpaid":
          return paymentStatus === "UNPAID";
        case "partial":
          return paymentStatus === "PARTIAL";
        case "paid":
          return paymentStatus === "PAID";
        case "overdue":
          return daysOverdue > 0 && paymentStatus !== "PAID";
        default:
          return true;
      }
    });
  }, [data, statusFilter]);

  return (
    <>
      <ListPage
        title="Accounts Receivable"
        description="Manage customer invoices and payments"
        data={filteredData}
        columns={columns}
        filters={filters}
        actions={actions}
        onFilter={(key, value) => {
          if (key === "status") {
            setStatusFilter(value);
          }
        }}
        onRefresh={fetchInvoices}
        isLoading={loading}
        emptyMessage="No AR invoices found"
        emptyAction={{
          label: "Create Sales Order",
          href: "/erp/sales/sales-orders/new",
        }}
      />

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IconReceipt className="h-5 w-5" />
              Record Payment
            </DialogTitle>
            <DialogDescription>
              {selectedInvoice && (
                <>
                  Recording payment for invoice{" "}
                  <strong>{selectedInvoice.invoiceNumber}</strong>
                  <br />
                  Outstanding balance:{" "}
                  <strong>
                    $
                    {(
                      selectedInvoice.totalAmount - selectedInvoice.paidAmount
                    ).toFixed(2)}
                  </strong>
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="paymentAmount">Payment Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  $
                </span>
                <Input
                  id="paymentAmount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={
                    selectedInvoice
                      ? selectedInvoice.totalAmount - selectedInvoice.paidAmount
                      : undefined
                  }
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="pl-8"
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPaymentDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={submitPayment} disabled={isSubmitting}>
              {isSubmitting ? "Recording..." : "Record Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
