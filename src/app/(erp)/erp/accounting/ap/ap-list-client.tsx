"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { IconEye, IconCash, IconReceipt, IconCheck } from "@tabler/icons-react";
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

interface APInvoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string | Date;
  dueDate: string | Date;
  totalAmount: number;
  paidAmount: number;
  status: string;
  supplier: {
    id: string;
    name: string;
  };
  grn?: {
    id: string;
    grnNumber: string;
  } | null;
}

type PaymentStatus = "UNPAID" | "PARTIAL" | "PAID";

function getPaymentStatus(invoice: APInvoice): PaymentStatus {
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

export default function APListClient({
  initialData,
}: {
  initialData: APInvoice[];
}) {
  const router = useRouter();
  const [data, setData] = React.useState<APInvoice[]>(initialData);
  const [loading, setLoading] = React.useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = React.useState(false);
  const [selectedInvoice, setSelectedInvoice] = React.useState<APInvoice | null>(
    null
  );
  const [paymentAmount, setPaymentAmount] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchInvoices = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/erp/accounting/ap");
      if (!res.ok) throw new Error("Failed to fetch AP invoices");
      const result = await res.json();
      setData(result.data || []);
    } catch (error) {
      toast.error("Failed to load AP invoices");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRecordPayment = (invoice: APInvoice) => {
    setSelectedInvoice(invoice);
    const outstandingAmount = invoice.totalAmount - invoice.paidAmount;
    setPaymentAmount(outstandingAmount.toFixed(2));
    setPaymentDialogOpen(true);
  };

  const handleApprove = async (invoice: APInvoice) => {
    try {
      const res = await fetch(`/api/erp/accounting/ap/${invoice.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "OPEN" }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to approve invoice");
      }

      toast.success(`Invoice ${invoice.invoiceNumber} approved`);
      await fetchInvoices();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to approve invoice"
      );
    }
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
      toast.error(
        `Amount cannot exceed outstanding balance of $${outstanding.toFixed(2)}`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `/api/erp/accounting/ap/${selectedInvoice.id}/payment`,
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

  const columns: ListPageColumn<APInvoice>[] = [
    {
      key: "invoiceNumber",
      label: "Bill #",
      sortable: true,
      render: (invoice) => (
        <button
          onClick={() => router.push(`/erp/accounting/ap/${invoice.id}`)}
          className="font-medium text-primary hover:underline"
        >
          {invoice.invoiceNumber}
        </button>
      ),
    },
    {
      key: "supplier",
      label: "Supplier",
      sortable: true,
      render: (invoice) => (
        <div className="font-medium">{invoice.supplier.name}</div>
      ),
    },
    {
      key: "grnNumber",
      label: "GRN",
      render: (invoice) => {
        if (invoice.grn) {
          return (
            <button
              onClick={() =>
                router.push(`/erp/procurement/grn/${invoice.grn?.id}`)
              }
              className="text-sm text-muted-foreground hover:text-primary hover:underline"
            >
              {invoice.grn.grnNumber}
            </button>
          );
        }
        return <span className="text-sm text-muted-foreground">—</span>;
      },
    },
    {
      key: "invoiceDate",
      label: "Bill Date",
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
          <span className={isOverdue ? "font-medium text-destructive" : ""}>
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
          {invoice.paidAmount > 0 &&
            invoice.paidAmount < invoice.totalAmount && (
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
        // Map DB status to display
        const displayStatus =
          invoice.status === "OPEN" ||
          invoice.status === "PARTIAL" ||
          invoice.status === "PAID"
            ? getPaymentStatus(invoice)
            : invoice.status;

        const statusColors: Record<
          string,
          "default" | "secondary" | "destructive" | "outline" | "success" | "warning"
        > = {
          DRAFT: "secondary",
          PENDING: "warning",
          OPEN: "default",
          UNPAID: "destructive",
          PARTIAL: "warning",
          PAID: "success",
          OVERDUE: "destructive",
          WRITTEN_OFF: "outline",
        };

        return (
          <Badge variant={statusColors[displayStatus] || "default"}>
            {displayStatus}
          </Badge>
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

  const actions: ListPageAction<APInvoice>[] = [
    {
      label: "View Bill",
      icon: IconEye,
      onClick: (invoice) => router.push(`/erp/accounting/ap/${invoice.id}`),
      variant: "ghost",
    },
    {
      label: "Approve",
      icon: IconCheck,
      onClick: handleApprove,
      variant: "outline",
      hidden: (invoice) => invoice.status !== "PENDING",
    },
    {
      label: "Record Payment",
      icon: IconCash,
      onClick: handleRecordPayment,
      variant: "default",
      hidden: (invoice) =>
        getPaymentStatus(invoice) === "PAID" || invoice.status === "DRAFT",
    },
  ];

  const filters = [
    {
      key: "status",
      label: "Status",
      type: "select" as const,
      options: [
        { label: "All", value: "" },
        { label: "Draft", value: "draft" },
        { label: "Pending", value: "pending" },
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
        case "draft":
          return invoice.status === "DRAFT";
        case "pending":
          return invoice.status === "PENDING";
        case "unpaid":
          return paymentStatus === "UNPAID" && invoice.status !== "DRAFT";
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
        title="Accounts Payable"
        description="Manage supplier bills and payments"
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
        emptyMessage="No AP invoices found"
        emptyAction={{
          label: "Create Purchase Order",
          href: "/erp/procurement/purchase-orders/new",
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
                  Recording payment for bill{" "}
                  <strong>{selectedInvoice.invoiceNumber}</strong>
                  <br />
                  Supplier: <strong>{selectedInvoice.supplier.name}</strong>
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
