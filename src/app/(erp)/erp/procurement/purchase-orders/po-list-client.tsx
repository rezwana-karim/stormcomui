"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { IconPlus, IconFileInvoice, IconCheck, IconX } from "@tabler/icons-react";
import { toast } from "sonner";

import { ListPage, type ListPageColumn, type ListPageAction } from "../../components/patterns/list-page";
import { Badge } from "@/components/ui/badge";

interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplier: { name: string; code: string };
  orderDate: string | Date;
  expectedDate: string | Date | null;
  status: string;
  totalAmount: number;
}

export default function PurchaseOrdersClient({ initialData }: { initialData: PurchaseOrder[] }) {
  const router = useRouter();
  const [data, setData] = React.useState<PurchaseOrder[]>(initialData);
  const [loading, setLoading] = React.useState(false);

  const fetchPOs = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/erp/procurement/purchase-orders");
      if (!res.ok) throw new Error("Failed to fetch purchase orders");
      const newData = await res.json();
      setData(newData);
    } catch (error) {
      toast.error("Failed to load purchase orders");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleApprove = async (po: PurchaseOrder) => {
    try {
      const res = await fetch(`/api/erp/procurement/purchase-orders/${po.id}/approve`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to approve");
      toast.success(`PO ${po.poNumber} approved`);
      await fetchPOs();
    } catch (error) {
      toast.error("Failed to approve purchase order");
      console.error(error);
    }
  };

  const handleDelete = async (po: PurchaseOrder) => {
    if (!confirm(`Delete PO ${po.poNumber}?`)) return;
    try {
      const res = await fetch(`/api/erp/procurement/purchase-orders/${po.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      toast.success("Purchase order deleted");
      await fetchPOs();
    } catch (error) {
      toast.error("Failed to delete purchase order");
      console.error(error);
    }
  };

  const columns: ListPageColumn<PurchaseOrder>[] = [
    {
      key: "poNumber",
      label: "PO Number",
      sortable: true,
      render: (po) => (
        <button
          onClick={() => router.push(`/erp/procurement/purchase-orders/${po.id}`)}
          className="font-medium text-primary hover:underline"
        >
          {po.poNumber}
        </button>
      ),
    },
    {
      key: "supplier",
      label: "Supplier",
      render: (po) => <span>{po.supplier.name}</span>,
    },
    {
      key: "orderDate",
      label: "Order Date",
      sortable: true,
      render: (po) => new Date(po.orderDate).toLocaleDateString(),
    },
    {
      key: "expectedDate",
      label: "Expected Date",
      sortable: true,
      render: (po) => po.expectedDate ? new Date(po.expectedDate).toLocaleDateString() : "—",
    },
    {
      key: "status",
      label: "Status",
      render: (po) => {
        const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
          DRAFT: "secondary",
          SUBMITTED: "default",
          APPROVED: "success",
          PARTIAL: "warning",
          CLOSED: "outline",
          CANCELLED: "destructive",
        };
        return <Badge variant={statusColors[po.status] || "default"}>{po.status}</Badge>;
      },
    },
    {
      key: "totalAmount",
      label: "Total",
      sortable: true,
      render: (po) => `$${po.totalAmount.toFixed(2)}`,
    },
  ];

  const actions: ListPageAction<PurchaseOrder>[] = [
    {
      label: "Edit",
      onClick: (po) => router.push(`/erp/procurement/purchase-orders/${po.id}/edit`),
      variant: "outline",
      hidden: (po) => po.status !== "DRAFT",
    },
    {
      label: "Approve",
      icon: IconCheck,
      onClick: handleApprove,
      variant: "default",
      hidden: (po) => po.status !== "SUBMITTED",
    },
    {
      label: "View",
      icon: IconFileInvoice,
      onClick: (po) => router.push(`/erp/procurement/purchase-orders/${po.id}`),
      variant: "ghost",
    },
    {
      label: "Delete",
      icon: IconX,
      onClick: handleDelete,
      variant: "destructive",
      hidden: (po) => po.status !== "DRAFT",
    },
  ];

  const filters = [
    {
      key: "status",
      label: "Status",
      type: "select" as const,
      options: [
        { label: "All", value: "" },
        { label: "Draft", value: "DRAFT" },
        { label: "Submitted", value: "SUBMITTED" },
        { label: "Approved", value: "APPROVED" },
        { label: "Partial", value: "PARTIAL" },
        { label: "Closed", value: "CLOSED" },
      ],
    },
  ];

  return (
    <ListPage
      title="Purchase Orders"
      description="Manage purchase orders and procurement"
      data={data}
      columns={columns}
      actions={actions}
      filters={filters}
      onRefresh={fetchPOs}
      createHref="/erp/procurement/purchase-orders/new"
      isLoading={loading}
    />
  );
}
