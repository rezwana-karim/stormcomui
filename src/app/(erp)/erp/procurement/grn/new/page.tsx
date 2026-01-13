import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GRNForm } from "./grn-form";

export const metadata = {
  title: "New Goods Receipt Note | StormCom",
};

export default async function NewGRNPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.user.organizationId) {
    redirect("/api/auth/signin");
  }

  const organizationId = session.user.organizationId;
  const userId = session.user.id;

  // Check for qa:approve permission
  const hasQAApprove = session.user.permissions?.includes("qa:approve") || false;

  // Load approved purchase orders with lines
  const purchaseOrders = await prisma.erpPurchaseOrder.findMany({
    where: {
      organizationId,
      status: "APPROVED",
    },
    select: {
      id: true,
      poNumber: true,
      orderDate: true,
      supplier: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
      lines: {
        select: {
          id: true,
          quantity: true,
          receivedQuantity: true,
          remainingQuantity: true,
          unitPrice: true,
          item: {
            select: {
              id: true,
              sku: true,
              name: true,
              uom: true,
              shelfLifeDays: true,
              minShelfLifeDays: true,
            },
          },
        },
        where: {
          remainingQuantity: {
            gt: 0,
          },
        },
      },
    },
    orderBy: { orderDate: "desc" },
  });

  // Load warehouses with locations
  const warehouses = await prisma.erpWarehouse.findMany({
    where: {
      organizationId,
      isActive: true,
    },
    select: {
      id: true,
      code: true,
      name: true,
      locations: {
        select: {
          id: true,
          code: true,
          zone: true,
          aisle: true,
          bin: true,
          storageCondition: true,
        },
        orderBy: { code: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">New Goods Receipt Note</h2>
      </div>
      <GRNForm
        purchaseOrders={purchaseOrders}
        warehouses={warehouses}
        organizationId={organizationId}
        userId={userId}
        hasQAApprove={hasQAApprove}
      />
    </div>
  );
}
