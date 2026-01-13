import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SalesOrderForm } from "./sales-order-form";

export const metadata = {
  title: "New Sales Order | StormCom",
};

export default async function NewSalesOrderPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.user.organizationId) {
    redirect("/api/auth/signin");
  }

  const organizationId = session.user.organizationId;

  // Load customers for dropdown
  const customers = await prisma.customer.findMany({
    where: {
      store: {
        organizationId,
      },
      deletedAt: null,
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
    },
    orderBy: { lastName: "asc" },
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

  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">New Sales Order</h2>
      </div>
      <SalesOrderForm
        customers={customers}
        items={items}
        organizationId={organizationId}
      />
    </div>
  );
}
