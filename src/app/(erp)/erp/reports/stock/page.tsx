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
      quantityOnHand: {
        gt: 0, // Only items with stock
      },
    },
    include: {
      item: {
        select: {
          code: true,
          name: true,
          category: true,
          unitOfMeasure: true,
          unitCost: true,
        },
      },
      warehouse: {
        select: {
          code: true,
          name: true,
        },
      },
    },
  });

  // Group by item
  const itemMap = new Map<string, any>();

  for (const balance of stockBalances) {
    const itemId = balance.itemId;

    if (!itemMap.has(itemId)) {
      itemMap.set(itemId, {
        itemId,
        itemCode: balance.item.code,
        itemName: balance.item.name,
        category: balance.item.category,
        unitOfMeasure: balance.item.unitOfMeasure,
        unitCost: balance.item.unitCost,
        totalQuantity: 0,
        warehouses: [],
        earliestExpiry: null as Date | null,
        totalValue: 0,
      });
    }

    const item = itemMap.get(itemId);
    item.totalQuantity += balance.quantityOnHand;
    item.warehouses.push({
      code: balance.warehouse.code,
      name: balance.warehouse.name,
      quantity: balance.quantityOnHand,
    });

    // Calculate value
    if (balance.item.unitCost) {
      item.totalValue += balance.quantityOnHand * balance.item.unitCost;
    }
  }

  // Get earliest expiry dates for each item
  for (const [itemId, item] of itemMap.entries()) {
    const earliestLot = await prisma.erpLot.findFirst({
      where: {
        organizationId,
        itemId,
        expiryDate: {
          not: null,
        },
        quantity: {
          gt: 0,
        },
      },
      orderBy: {
        expiryDate: "asc",
      },
      select: {
        expiryDate: true,
      },
    });

    if (earliestLot?.expiryDate) {
      item.earliestExpiry = earliestLot.expiryDate;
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
