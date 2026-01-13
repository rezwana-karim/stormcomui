import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PurchaseOrderForm } from "./purchase-order-form";

export const metadata = {
  title: "New Purchase Order | StormCom",
};

export default async function NewPurchaseOrderPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.user.organizationId) {
    redirect("/api/auth/signin");
  }

  const organizationId = session.user.organizationId;

  // Load suppliers for dropdown
  const suppliers = await prisma.erpSupplier.findMany({
    where: {
      organizationId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      code: true,
      contactInfo: true,
    },
    orderBy: { name: "asc" },
  });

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
      dosageForm: true,
    },
    orderBy: { name: "asc" },
  });

  // Load warehouses for delivery location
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
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">New Purchase Order</h2>
      </div>
      <PurchaseOrderForm
        suppliers={suppliers}
        items={items}
        warehouses={warehouses}
        organizationId={organizationId}
      />
    </div>
  );
}
