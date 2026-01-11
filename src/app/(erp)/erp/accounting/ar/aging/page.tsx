/**
 * AR Aging Report
 * 
 * Shows customer balances by aging buckets
 * Helps track receivables and collection priorities
 */

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ARAgingClient } from "./ar-aging-client";

export const metadata = {
  title: "AR Aging Report | StormCom ERP",
  description: "Accounts Receivable aging analysis",
};

interface CustomerAging {
  customerId: string;
  customerName: string;
  current: number;
  days31to60: number;
  days61to90: number;
  over90: number;
  total: number;
  invoiceCount: number;
}

async function getARAgingData(organizationId: string) {
  // Get all unpaid AR invoices
  const invoices = await prisma.erpARInvoice.findMany({
    where: {
      organizationId,
      status: {
        in: ["OPEN", "PARTIAL"],
      },
    },
  });

  // Group by customer and calculate aging
  const customerMap = new Map<string, CustomerAging>();
  const now = new Date();

  for (const invoice of invoices) {
    const customerId = invoice.customerId || "UNKNOWN";
    const daysOverdue = Math.floor(
      (now.getTime() - new Date(invoice.dueDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    const balance = invoice.totalAmount - (invoice.paidAmount || 0);

    if (!customerMap.has(customerId)) {
      customerMap.set(customerId, {
        customerId,
        customerName: invoice.customerName || "Unknown Customer",
        current: 0, // 0-30 days
        days31to60: 0,
        days61to90: 0,
        over90: 0,
        total: 0,
        invoiceCount: 0,
      });
    }

    const customer = customerMap.get(customerId)!;
    customer.invoiceCount++;
    customer.total += balance;

    // Categorize by aging bucket
    if (daysOverdue <= 30) {
      customer.current += balance;
    } else if (daysOverdue <= 60) {
      customer.days31to60 += balance;
    } else if (daysOverdue <= 90) {
      customer.days61to90 += balance;
    } else {
      customer.over90 += balance;
    }
  }

  return Array.from(customerMap.values()).sort((a, b) =>
    a.customerName.localeCompare(b.customerName)
  );
}

export default async function ARAgingPage() {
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

  const data = await getARAgingData(membership.organizationId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">AR Aging Report</h1>
        <p className="text-muted-foreground mt-2">
          Accounts Receivable aging analysis by customer
        </p>
      </div>

      <ARAgingClient data={data} />
    </div>
  );
}
