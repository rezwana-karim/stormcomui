import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdjustmentForm } from "./adjustment-form";

export const metadata = {
  title: "New Inventory Adjustment | StormCom ERP",
};

export default async function NewAdjustmentPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.user.organizationId) {
    redirect("/api/auth/signin");
  }

  const organizationId = session.user.organizationId;

  // Load active items for line selection
  const items = await prisma.erpItem.findMany({
    where: {
      organizationId,
      status: "ACTIVE",
    },
    select: {
      id: true,
      sku: true,
      name: true,
      uom: true,
      standardCost: true,
    },
    orderBy: { name: "asc" },
  });

  // Load lots (filtered by item on client side)
  const lots = await prisma.erpLot.findMany({
    where: {
      organizationId,
      status: { in: ["RELEASED", "QUARANTINE"] },
    },
    select: {
      id: true,
      lotNumber: true,
      itemId: true,
      expiryDate: true,
      status: true,
    },
    orderBy: { lotNumber: "asc" },
  });

  // Load warehouses
  const warehouses = await prisma.erpWarehouse.findMany({
    where: {
      organizationId,
      isActive: true,
    },
    select: {
      id: true,
      code: true,
      name: true,
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">New Inventory Adjustment</h2>
      </div>
      <AdjustmentForm
        items={items}
        lots={lots}
        warehouses={warehouses}
        organizationId={organizationId}
      />
    </div>
  );
}
