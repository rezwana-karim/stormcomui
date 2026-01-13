"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { IconTrash, IconEye } from "@tabler/icons-react";
import { toast } from "sonner";

import { ListPage, type ListPageColumn, type ListPageAction } from "../../components/patterns/list-page";
import { Badge } from "@/components/ui/badge";

interface AdjustmentLine {
  id: string;
  item: { name: string; sku: string };
  lot: { lotNumber: string };
  quantityDelta: number;
  unitCost: number;
}

interface InventoryAdjustment {
  id: string;
  adjustmentNumber: string;
  adjustmentDate: string | Date;
  itemId: string;
  lotId: string;
  warehouseId: string;
  quantityDelta: number;
  reason: string;
  status: string;
  createdBy: string;
  lines: AdjustmentLine[];
}

// Infer adjustment type from quantityDelta and reason
function getAdjustmentType(adjustment: InventoryAdjustment): string {
  const reason = adjustment.reason?.toLowerCase() || "";
  if (reason.includes("transfer")) return "TRANSFER";
  if (reason.includes("write") || reason.includes("off") || reason.includes("damage") || reason.includes("expired")) return "WRITE_OFF";
  if (adjustment.quantityDelta > 0) return "RECEIPT";
  return "ISSUE";
}

const typeColors: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
  RECEIPT: "success",
  ISSUE: "warning",
  TRANSFER: "default",
  WRITE_OFF: "destructive",
};

const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
  DRAFT: "secondary",
  POSTED: "success",
  APPROVED: "success",
  PENDING: "warning",
};

export default function AdjustmentsClient({ initialData }: { initialData: InventoryAdjustment[] }) {
  const router = useRouter();
  const [data, setData] = React.useState<InventoryAdjustment[]>(initialData);
  const [loading, setLoading] = React.useState(false);

  const fetchAdjustments = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/erp/inventory/adjustments");
      if (!res.ok) throw new Error("Failed to fetch adjustments");
      const newData = await res.json();
      setData(newData);
    } catch (error) {
      toast.error("Failed to load adjustments");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDelete = async (adjustment: InventoryAdjustment) => {
    if (!confirm(`Delete adjustment ${adjustment.adjustmentNumber}?`)) return;
    try {
      const res = await fetch(`/api/erp/inventory/adjustments/${adjustment.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      toast.success("Adjustment deleted");
      await fetchAdjustments();
    } catch (error) {
      toast.error("Failed to delete adjustment");
      console.error(error);
    }
  };

  const columns: ListPageColumn<InventoryAdjustment>[] = [
    {
      key: "adjustmentNumber",
      label: "Adjustment #",
      sortable: true,
      render: (adj) => (
        <button
          onClick={() => router.push(`/erp/inventory/adjustments/${adj.id}`)}
          className="font-medium text-primary hover:underline"
        >
          {adj.adjustmentNumber}
        </button>
      ),
    },
    {
      key: "adjustmentDate",
      label: "Date",
      sortable: true,
      render: (adj) => new Date(adj.adjustmentDate).toLocaleDateString(),
    },
    {
      key: "type",
      label: "Type",
      render: (adj) => {
        const type = getAdjustmentType(adj);
        return <Badge variant={typeColors[type] || "default"}>{type}</Badge>;
      },
    },
    {
      key: "status",
      label: "Status",
      render: (adj) => (
        <Badge variant={statusColors[adj.status] || "default"}>{adj.status}</Badge>
      ),
    },
    {
      key: "reason",
      label: "Reason",
      render: (adj) => (
        <span className="max-w-[200px] truncate" title={adj.reason}>
          {adj.reason}
        </span>
      ),
    },
    {
      key: "linesCount",
      label: "Items",
      render: (adj) => (
        <span className="text-muted-foreground">
          {adj.lines?.length || 1} item{(adj.lines?.length || 1) !== 1 ? "s" : ""}
        </span>
      ),
    },
    {
      key: "quantityDelta",
      label: "Quantity",
      sortable: true,
      render: (adj) => {
        // Sum up all line quantities if lines exist, otherwise use main quantityDelta
        const totalQty = adj.lines?.length > 0 
          ? adj.lines.reduce((sum, line) => sum + line.quantityDelta, 0)
          : adj.quantityDelta;
        const isPositive = totalQty > 0;
        return (
          <span className={isPositive ? "text-green-600" : "text-red-600"}>
            {isPositive ? "+" : ""}{totalQty}
          </span>
        );
      },
    },
  ];

  const actions: ListPageAction<InventoryAdjustment>[] = [
    {
      label: "View",
      icon: IconEye,
      onClick: (adj) => router.push(`/erp/inventory/adjustments/${adj.id}`),
      variant: "ghost",
    },
    {
      label: "Delete",
      icon: IconTrash,
      onClick: handleDelete,
      variant: "destructive",
      hidden: (adj) => adj.status !== "DRAFT",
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
      title="Inventory Adjustments"
      description="Manage inventory adjustments, receipts, issues, and write-offs"
      data={data}
      columns={columns}
      actions={actions}
      filters={filters}
      onRefresh={fetchAdjustments}
      createHref="/erp/inventory/adjustments/new"
      createLabel="New Adjustment"
      isLoading={loading}
      emptyMessage="No inventory adjustments found"
      emptyAction={{
        label: "Create your first adjustment",
        href: "/erp/inventory/adjustments/new",
      }}
    />
  );
}
