"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { IconPlus, IconCheck, IconFileInvoice } from "@tabler/icons-react";
import { toast } from "sonner";

import { ListPage, type ListPageColumn, type ListPageAction } from "../../components/patterns/list-page";
import { Badge } from "@/components/ui/badge";

interface GRN {
  id: string;
  grnNumber: string;
  purchaseOrder: { id: string; poNumber: string; supplier: { name: string } };
  receiveDate: string | Date;
  status: string;
  warehouse: { name: string };
}

export default function GRNListClient({ initialData }: { initialData: GRN[] }) {
  const router = useRouter();
  const [data, setData] = React.useState<GRN[]>(initialData);
  const [loading, setLoading] = React.useState(false);

  const fetchGRNs = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/erp/procurement/grn");
      if (!res.ok) throw new Error("Failed to fetch GRNs");
      const newData = await res.json();
      setData(newData);
    } catch (error) {
      toast.error("Failed to load GRNs");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handlePost = async (grn: GRN) => {
    if (!confirm(`Post GRN ${grn.grnNumber}? This will update inventory and cannot be undone.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/erp/procurement/grn/${grn.id}/post`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to post");
      
      toast.success(`GRN ${grn.grnNumber} posted successfully`, {
        description: "Stock balances updated",
      });
      await fetchGRNs();
    } catch (error) {
      toast.error("Failed to post GRN");
      console.error(error);
    }
  };

  const columns: ListPageColumn<GRN>[] = [
    {
      key: "grnNumber",
      label: "GRN Number",
      sortable: true,
      render: (grn) => (
        <button
          onClick={() => router.push(`/erp/procurement/grn/${grn.id}`)}
          className="font-medium text-primary hover:underline"
        >
          {grn.grnNumber}
        </button>
      ),
    },
    {
      key: "poNumber",
      label: "PO Number",
      render: (grn) => (
        <button
          onClick={() => router.push(`/erp/procurement/purchase-orders/${grn.purchaseOrder.id}`)}
          className="text-sm hover:underline text-muted-foreground"
        >
          {grn.purchaseOrder.poNumber}
        </button>
      ),
    },
    {
      key: "supplier",
      label: "Supplier",
      render: (grn) => <span>{grn.purchaseOrder.supplier.name}</span>,
    },
    {
      key: "receiveDate",
      label: "Receive Date",
      sortable: true,
      render: (grn) => new Date(grn.receiveDate).toLocaleDateString(),
    },
    {
      key: "warehouse",
      label: "Warehouse",
      render: (grn) => <span>{grn.warehouse.name}</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (grn) => {
        const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
          DRAFT: "warning",
          POSTED: "success",
        };
        return <Badge variant={statusColors[grn.status] || "default"}>{grn.status}</Badge>;
      },
    },
  ];

  const actions: ListPageAction<GRN>[] = [
    {
      label: "Post",
      icon: IconCheck,
      onClick: handlePost,
      variant: "default",
      hidden: (grn) => grn.status !== "DRAFT",
    },
    {
      label: "View",
      icon: IconFileInvoice,
      onClick: (grn) => router.push(`/erp/procurement/grn/${grn.id}`),
      variant: "ghost",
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
        { label: "Posted", value: "POSTED" },
      ],
    },
  ];

  return (
    <ListPage
      title="Goods Receipt Notes (GRN)"
      description="Receive inventory from purchase orders"
      data={data}
      columns={columns}
      actions={actions}
      filters={filters}
      onRefresh={fetchGRNs}
      createHref="/erp/procurement/grn/new"
      isLoading={loading}
    />
  );
}
