"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { IconPlus, IconTruck, IconFileInvoice, IconX } from "@tabler/icons-react";
import { toast } from "sonner";

import { ListPage, type ListPageColumn, type ListPageAction } from "../../components/patterns/list-page";
import { Badge } from "@/components/ui/badge";

interface SalesOrder {
  id: string;
  soNumber: string;
  customerName: string;
  customer: { firstName: string; lastName: string; email: string } | null;
  orderDate: string | Date;
  requestedDate: string | Date | null;
  status: string;
  totalAmount: number;
}

export default function SalesOrdersClient({ initialData }: { initialData: SalesOrder[] }) {
  const router = useRouter();
  const [data, setData] = React.useState<SalesOrder[]>(initialData);
  const [loading, setLoading] = React.useState(false);

  const fetchSOs = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/erp/sales/sales-orders");
      if (!res.ok) throw new Error("Failed to fetch sales orders");
      const newData = await res.json();
      setData(newData);
    } catch (error) {
      toast.error("Failed to load sales orders");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAllocate = async (so: SalesOrder) => {
    try {
      const res = await fetch(`/api/erp/sales/sales-orders/${so.id}/allocate`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to allocate");
      
      const result = await res.json();
      toast.success(`SO ${so.soNumber} allocated using FEFO`, {
        description: result.message || "Stock allocated successfully",
      });
      await fetchSOs();
    } catch (error) {
      toast.error("Failed to allocate sales order");
      console.error(error);
    }
  };

  const handleCreateShipment = (so: SalesOrder) => {
    router.push(`/erp/sales/shipments/new?soId=${so.id}`);
  };

  const handleDelete = async (so: SalesOrder) => {
    if (!confirm(`Delete SO ${so.soNumber}?`)) return;
    try {
      const res = await fetch(`/api/erp/sales/sales-orders/${so.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      toast.success("Sales order deleted");
      await fetchSOs();
    } catch (error) {
      toast.error("Failed to delete sales order");
      console.error(error);
    }
  };

  const columns: ListPageColumn<SalesOrder>[] = [
    {
      key: "soNumber",
      label: "SO Number",
      sortable: true,
      render: (so) => (
        <button
          onClick={() => router.push(`/erp/sales/sales-orders/${so.id}`)}
          className="font-medium text-primary hover:underline"
        >
          {so.soNumber}
        </button>
      ),
    },
    {
      key: "customer",
      label: "Customer",
      render: (so) => (
        <div>
          <div className="font-medium">
            {so.customer ? `${so.customer.firstName} ${so.customer.lastName}` : so.customerName}
          </div>
          <div className="text-sm text-muted-foreground">{so.customer?.email || "—"}</div>
        </div>
      ),
    },
    {
      key: "orderDate",
      label: "Order Date",
      sortable: true,
      render: (so) => new Date(so.orderDate).toLocaleDateString(),
    },
    {
      key: "requestedDate",
      label: "Requested Date",
      sortable: true,
      render: (so) => {
        if (!so.requestedDate) return "—";
        const reqDate = new Date(so.requestedDate);
        const daysUntil = Math.ceil((reqDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        const isUrgent = daysUntil <= 3 && daysUntil >= 0;
        const isOverdue = daysUntil < 0;

        return (
          <span className={isOverdue ? "text-destructive font-medium" : isUrgent ? "text-orange-600 font-medium" : ""}>
            {reqDate.toLocaleDateString()}
            {isOverdue && " (OVERDUE)"}
            {isUrgent && !isOverdue && ` (${daysUntil}d)`}
          </span>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      render: (so) => {
        const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
          DRAFT: "secondary",
          CONFIRMED: "default",
          ALLOCATED: "success",
          SHIPPED: "outline",
          INVOICED: "outline",
          CLOSED: "secondary",
          CANCELLED: "destructive",
        };
        return <Badge variant={statusColors[so.status] || "default"}>{so.status}</Badge>;
      },
    },
    {
      key: "totalAmount",
      label: "Total",
      sortable: true,
      render: (so) => `$${so.totalAmount.toFixed(2)}`,
    },
  ];

  const actions: ListPageAction<SalesOrder>[] = [
    {
      label: "Allocate (FEFO)",
      icon: IconPlus,
      onClick: handleAllocate,
      variant: "default",
      hidden: (so) => so.status !== "CONFIRMED",
    },
    {
      label: "Create Shipment",
      icon: IconTruck,
      onClick: handleCreateShipment,
      variant: "outline",
      hidden: (so) => so.status !== "ALLOCATED",
    },
    {
      label: "View",
      icon: IconFileInvoice,
      onClick: (so) => router.push(`/erp/sales/sales-orders/${so.id}`),
      variant: "ghost",
    },
    {
      label: "Delete",
      icon: IconX,
      onClick: handleDelete,
      variant: "destructive",
      hidden: (so) => so.status !== "DRAFT",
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
        { label: "Confirmed", value: "CONFIRMED" },
        { label: "Allocated", value: "ALLOCATED" },
        { label: "Shipped", value: "SHIPPED" },
        { label: "Closed", value: "CLOSED" },
      ],
    },
    {
      key: "urgent",
      label: "Urgency",
      type: "select" as const,
      options: [
        { label: "All", value: "" },
        { label: "Urgent (≤3 days)", value: "true" },
      ],
    },
  ];

  return (
    <ListPage
      title="Sales Orders"
      description="Manage customer orders and FEFO allocation"
      data={data}
      columns={columns}
      actions={actions}
      filters={filters}
      onRefresh={fetchSOs}
      createHref="/erp/sales/sales-orders/new"
      isLoading={loading}
    />
  );
}
