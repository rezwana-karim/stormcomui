/**
 * AP Aging Report
 * 
 * Shows supplier balances by aging buckets
 * Helps track payables and payment priorities
 */

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { APAgingClient } from "./ap-aging-client";

export const metadata = {
  title: "AP Aging Report | StormCom ERP",
  description: "Accounts Payable aging analysis",
};

interface SupplierBillWithSupplier {
  supplierId: string;
  dueDate: Date;
  totalAmount: number;
  paidAmount: number;
  supplier: {
    code: string | null;
    name: string;
  } | null;
}

interface SupplierAging {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  current: number;
  days31to60: number;
  days61to90: number;
  over90: number;
  total: number;
  billCount: number;
}

async function getAPAgingData(organizationId: string) {
  // Get all unpaid supplier bills
  const bills = await prisma.erpSupplierBill.findMany({
    where: {
      organizationId,
      status: {
        in: ["OPEN", "PARTIAL"], // Use actual enum values
      },
    },
    include: {
      supplier: {
        select: {
          code: true,
          name: true,
        },
      },
    },
  }) as SupplierBillWithSupplier[];

  // Group by supplier and calculate aging
  const supplierMap = new Map<string, SupplierAging>();
  const now = new Date();

  for (const bill of bills) {
    const supplierId = bill.supplierId;
    const daysOverdue = Math.floor(
      (now.getTime() - new Date(bill.dueDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    const balance = bill.totalAmount - (bill.paidAmount || 0);

    if (!supplierMap.has(supplierId)) {
      supplierMap.set(supplierId, {
        supplierId,
        supplierCode: bill.supplier?.code || "N/A",
        supplierName: bill.supplier?.name || "Unknown",
        current: 0, // 0-30 days
        days31to60: 0,
        days61to90: 0,
        over90: 0,
        total: 0,
        billCount: 0,
      });
    }

    const supplier = supplierMap.get(supplierId)!;
    supplier.billCount++;
    supplier.total += balance;

    // Categorize by aging bucket
    if (daysOverdue <= 30) {
      supplier.current += balance;
    } else if (daysOverdue <= 60) {
      supplier.days31to60 += balance;
    } else if (daysOverdue <= 90) {
      supplier.days61to90 += balance;
    } else {
      supplier.over90 += balance;
    }
  }

  return Array.from(supplierMap.values()).sort((a, b) =>
    a.supplierCode.localeCompare(b.supplierCode)
  );
}

export default async function APAgingPage() {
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

  const data = await getAPAgingData(membership.organizationId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">AP Aging Report</h1>
        <p className="text-muted-foreground mt-2">
          Accounts Payable aging analysis by supplier
        </p>
      </div>

      <APAgingClient data={data} />
    </div>
  );
}
