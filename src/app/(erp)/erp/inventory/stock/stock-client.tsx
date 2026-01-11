"use client";

import * as React from "react";
import { IconAlertTriangle, IconFilter, IconDownload } from "@tabler/icons-react";
import { toast } from "sonner";

import { ListPage, type ListPageColumn, type ListPageFilter } from "../../components/patterns/list-page";
import { Badge } from "@/components/ui/badge";

interface StockBalance {
  id: string;
  item: { name: string; sku: string; requiresPrescription: boolean };
  lot: { lotNumber: string; expiryDate: string; status: string };
  warehouse: { name: string; code: string };
  quantityOnHand: number;
  quantityAllocated: number;
  quantityAvailable: number;
}

export default function StockOnHandClient({ initialData }: { initialData: StockBalance[] }) {
  const [data, setData] = React.useState<StockBalance[]>(initialData);
  const [loading, setLoading] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<"normal" | "fefo">("normal");

  const fetchStock = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/erp/inventory/stock");
      if (!res.ok) throw new Error("Failed to fetch stock");
      const newData = await res.json();
      setData(newData);
    } catch (error) {
      toast.error("Failed to load stock");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Sort by expiry date for FEFO view
  const displayData = React.useMemo(() => {
    if (viewMode === "fefo") {
      return [...data].sort((a, b) => {
        const dateA = new Date(a.lot.expiryDate).getTime();
        const dateB = new Date(b.lot.expiryDate).getTime();
        return dateA - dateB;
      });
    }
    return data;
  }, [data, viewMode]);

  const columns: ListPageColumn<StockBalance>[] = [
    {
      key: "item",
      label: "Item",
      sortable: true,
      render: (stock) => (
        <div>
          <div className="font-medium">{stock.item.name}</div>
          <div className="text-sm text-muted-foreground">{stock.item.sku}</div>
          {stock.item.requiresPrescription && (
            <Badge variant="outline" className="mt-1">Rx</Badge>
          )}
        </div>
      ),
    },
    {
      key: "lot",
      label: "Lot / Expiry",
      sortable: true,
      render: (stock) => {
        const expiryDate = new Date(stock.lot.expiryDate);
        const daysToExpiry = Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        const isNearExpiry = daysToExpiry <= 90;
        const isExpired = daysToExpiry < 0;

        return (
          <div>
            <div className="font-medium">{stock.lot.lotNumber}</div>
            <div className={`text-sm flex items-center gap-1 ${isExpired ? 'text-destructive' : isNearExpiry ? 'text-orange-600' : 'text-muted-foreground'}`}>
              {isExpired || isNearExpiry ? <IconAlertTriangle className="h-3 w-3" /> : null}
              {expiryDate.toLocaleDateString()}
              {isExpired && " (EXPIRED)"}
              {!isExpired && isNearExpiry && ` (${daysToExpiry}d)`}
            </div>
          </div>
        );
      },
    },
    {
      key: "warehouse",
      label: "Warehouse",
      render: (stock) => <span>{stock.warehouse.name}</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (stock) => {
        const statusColors: Record<string, any> = {
          QUARANTINE: "warning",
          RELEASED: "success",
          REJECTED: "destructive",
          EXPIRED: "destructive",
          LOCKED: "secondary",
        };
        return <Badge variant={statusColors[stock.lot.status]}>{stock.lot.status}</Badge>;
      },
    },
    {
      key: "quantityOnHand",
      label: "On Hand",
      sortable: true,
      render: (stock) => (
        <span className={stock.quantityOnHand <= 0 ? "text-destructive font-medium" : ""}>
          {stock.quantityOnHand}
        </span>
      ),
    },
    {
      key: "quantityAllocated",
      label: "Allocated",
      sortable: true,
      render: (stock) => <span>{stock.quantityAllocated}</span>,
    },
    {
      key: "quantityAvailable",
      label: "Available",
      sortable: true,
      render: (stock) => (
        <span className={stock.quantityAvailable <= 10 ? "text-orange-600 font-medium" : "font-medium"}>
          {stock.quantityAvailable}
        </span>
      ),
    },
  ];

  const filters: ListPageFilter[] = [
    {
      key: "status",
      label: "Status",
      type: "select",
      options: [
        { label: "All", value: "" },
        { label: "Quarantine", value: "QUARANTINE" },
        { label: "Released", value: "RELEASED" },
        { label: "Rejected", value: "REJECTED" },
        { label: "Expired", value: "EXPIRED" },
      ],
    },
    {
      key: "lowStock",
      label: "Low Stock",
      type: "select",
      options: [
        { label: "All", value: "" },
        { label: "Low Stock Only", value: "true" },
      ],
    },
  ];

  const handleExport = () => {
    // Export to CSV
    const csv = [
      ["Item SKU", "Item Name", "Lot", "Expiry", "Warehouse", "Status", "On Hand", "Allocated", "Available"],
      ...displayData.map((stock) => [
        stock.item.sku,
        stock.item.name,
        stock.lot.lotNumber,
        new Date(stock.lot.expiryDate).toLocaleDateString(),
        stock.warehouse.name,
        stock.lot.status,
        stock.quantityOnHand,
        stock.quantityAllocated,
        stock.quantityAvailable,
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stock-on-hand-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Stock report exported");
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Badge
          variant={viewMode === "normal" ? "default" : "outline"}
          className="cursor-pointer"
          onClick={() => setViewMode("normal")}
        >
          Normal View
        </Badge>
        <Badge
          variant={viewMode === "fefo" ? "default" : "outline"}
          className="cursor-pointer"
          onClick={() => setViewMode("fefo")}
        >
          FEFO View (Sort by Expiry)
        </Badge>
      </div>

      <ListPage
        title="Stock On Hand"
        description="Current inventory levels across all warehouses"
        data={displayData}
        columns={columns}
        filters={filters}
        onRefresh={fetchStock}
        onExport={handleExport}
        loading={loading}
      />
    </div>
  );
}
