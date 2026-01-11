/**
 * Quarantine Report
 * 
 * Shows all inventory lots currently in QUARANTINE status
 * Helps track quality control items awaiting disposition
 */

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QuarantineReportClient } from "./quarantine-client";

export const metadata = {
  title: "Quarantine Report | StormCom ERP",
  description: "View all inventory lots in quarantine status",
};

async function getQuarantineData(organizationId: string) {
  const quarantineLots = await prisma.erpLot.findMany({
    where: {
      organizationId,
      status: "QUARANTINE",
    },
    include: {
      item: {
        select: {
          sku: true,
          name: true,
          category: true,
        },
      },
      stockBalances: {
        select: {
          quantity: true,
          warehouse: {
            select: {
              code: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "asc", // Oldest first to prioritize
    },
  }) as any[];

  // Calculate days in quarantine
  const now = new Date();
  const data = quarantineLots.map((lot: any) => {
    const daysInQuarantine = Math.floor(
      (now.getTime() - lot.createdAt.getTime()) / (1000 * 60 * 60 * 24)
    );
    
    const totalQty = lot.stockBalances?.reduce((sum: number, sb: any) => sum + (sb.quantity || 0), 0) || 0;
    const warehouses = lot.stockBalances?.map((sb: any) => sb.warehouse?.name).filter(Boolean).join(", ") || "N/A";

    return {
      id: lot.id,
      lotNumber: lot.lotNumber,
      itemCode: lot.item?.sku || "N/A",
      itemName: lot.item?.name || "Unknown",
      itemCategory: lot.item?.category || "N/A",
      warehouseCode: warehouses,
      warehouseName: warehouses,
      quantity: totalQty,
      unitOfMeasure: "UNIT",
      expiryDate: lot.expiryDate,
      daysInQuarantine,
      status: lot.status,
      createdAt: lot.createdAt,
      notes: "Pending QA approval",
    };
  });

  return data;
}

export default async function QuarantineReportPage() {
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

  const data = await getQuarantineData(membership.organizationId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Quarantine Report</h1>
        <p className="text-muted-foreground mt-2">
          All inventory lots currently in quarantine status
        </p>
      </div>

      <QuarantineReportClient data={data} />
    </div>
  );
}
