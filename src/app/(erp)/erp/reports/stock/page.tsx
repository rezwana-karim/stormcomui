/**
 * Stock Balance Report
 * 
 * Aggregated view of stock levels across all warehouses
 * Shows current on-hand quantities, warehouse distribution, and earliest expiry dates
 */

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { StockBalanceClient } from "./stock-client";

export const metadata = {
  title: "Stock Balance Report | StormCom ERP",
  description: "Aggregated stock levels across all warehouses",
};

async function getStockBalanceData(organizationId: string) {
  // Get all stock balances
  const stockBalances = await prisma.erpStockBalance.findMany({
    where: {
      organizationId,
      quantity: {
        gt: 0, // Only items with stock
      },
    },
    include: {
      item: {
        select: {
          sku: true,
          name: true,
          dosageForm: true,
          uom: true,
          standardCost: true,
        },
      },
      warehouse: {
        select: {
          code: true,
          name: true,
        },
      },
      lot: {
        select: {
          expiryDate: true,
        },
      },
    },
  });

  // Group by item
  const itemMap = new Map<string, {
    itemId: string;
    itemCode: string;
    itemName: string;
    category: string;
    unitOfMeasure: string;
    unitCost: number;
    totalQuantity: number;
    warehouses: { code: string; name: string; quantity: number }[];
    earliestExpiry: Date | null;
    totalValue: number;
  }>();

  for (const balance of stockBalances) {
    const itemId = balance.itemId;

    if (!itemMap.has(itemId)) {
      itemMap.set(itemId, {
        itemId,
        itemCode: balance.item?.sku || "N/A",
        itemName: balance.item?.name || "Unknown",
        category: balance.item?.dosageForm || "N/A",
        unitOfMeasure: balance.item?.uom || "UNIT",
        unitCost: balance.item?.standardCost || 0,
        totalQuantity: 0,
        warehouses: [],
        earliestExpiry: null,
        totalValue: 0,
      });
    }

    const item = itemMap.get(itemId)!;
    item.totalQuantity += balance.quantity || 0;
    item.warehouses.push({
      code: balance.warehouse?.code || "N/A",
      name: balance.warehouse?.name || "Unknown",
      quantity: balance.quantity || 0,
    });

    // Track earliest expiry
    if (balance.lot?.expiryDate) {
      if (!item.earliestExpiry || balance.lot.expiryDate < item.earliestExpiry) {
        item.earliestExpiry = balance.lot.expiryDate;
      }
    }

    // Calculate value
    if (balance.item?.standardCost) {
      item.totalValue += (balance.quantity || 0) * balance.item.standardCost;
    }
  }

  return Array.from(itemMap.values()).sort((a, b) =>
    a.itemCode.localeCompare(b.itemCode)
  );
}

export default async function StockBalanceReportPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  // Get user's active organization
  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
    },
    include: {
      organization: true,
    },
  });

  if (!membership) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold">No Organization</h2>
          <p className="text-muted-foreground mt-2">
            You need to be a member of an organization to view reports.
          </p>
        </div>
      </div>
    );
  }

  const data = await getStockBalanceData(membership.organizationId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Stock Balance Report</h1>
        <p className="text-muted-foreground mt-2">
          Aggregated inventory levels across all warehouses
        </p>
      </div>

      <StockBalanceClient data={data} />
    </div>
  );
}
