/**
 * Approvals Dashboard
 * 
 * Unified approval queue for all ERP workflows:
 * - LOT_RELEASE: Quality approval for manufacturing lots
 * - ADJUSTMENT: Inventory adjustment approvals
 * - JOURNAL_POST: GL journal entry posting approvals
 * - PRESCRIPTION_VERIFY: Prescription verification (future)
 */

import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ApprovalsClient } from "./approvals-client";

export const metadata = {
  title: "Approvals Dashboard | StormCom ERP",
  description: "Manage pending approval requests across all ERP modules",
};

async function getApprovalRequests(organizationId: string) {
  // Fetch pending lots awaiting QA approval
  const pendingLots = await prisma.erpLot.findMany({
    where: {
      organizationId,
      qaStatus: "PENDING",
    },
    include: {
      item: {
        select: {
          code: true,
          name: true,
        },
      },
      warehouse: {
        select: {
          code: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  // Fetch pending inventory adjustments
  const pendingAdjustments = await prisma.erpInventoryAdjustment.findMany({
    where: {
      organizationId,
      status: "PENDING",
    },
    include: {
      warehouse: {
        select: {
          code: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  // Fetch pending GL journals (DRAFT status)
  const pendingJournals = await prisma.erpGLJournal.findMany({
    where: {
      organizationId,
      status: "DRAFT",
    },
    orderBy: {
      journalDate: "desc",
    },
  });

  // Transform to unified format
  const approvalRequests = [
    ...pendingLots.map((lot) => ({
      id: lot.id,
      entityType: "ErpLot",
      entityId: lot.id,
      approvalType: "LOT_RELEASE",
      requestedBy: lot.createdBy || "System",
      requestedAt: lot.createdAt,
      status: "PENDING" as const,
      description: `${lot.item.name} - Lot ${lot.lotNumber}`,
      metadata: {
        lotNumber: lot.lotNumber,
        itemCode: lot.item.code,
        itemName: lot.item.name,
        warehouseCode: lot.warehouse.code,
        quantity: lot.quantity,
        expiryDate: lot.expiryDate,
      },
    })),
    ...pendingAdjustments.map((adj) => ({
      id: adj.id,
      entityType: "ErpInventoryAdjustment",
      entityId: adj.id,
      approvalType: "ADJUSTMENT",
      requestedBy: adj.createdBy || "System",
      requestedAt: adj.createdAt,
      status: "PENDING" as const,
      description: `${adj.adjustmentType} - ${adj.warehouse.name}`,
      metadata: {
        adjustmentNumber: adj.adjustmentNumber,
        adjustmentType: adj.adjustmentType,
        warehouseCode: adj.warehouse.code,
        warehouseName: adj.warehouse.name,
        reason: adj.reason,
      },
    })),
    ...pendingJournals.map((journal) => ({
      id: journal.id,
      entityType: "ErpGLJournal",
      entityId: journal.id,
      approvalType: "JOURNAL_POST",
      requestedBy: journal.createdBy || "System",
      requestedAt: journal.createdAt,
      status: "PENDING" as const,
      description: `Journal ${journal.journalNumber} - ${journal.description || "No description"}`,
      metadata: {
        journalNumber: journal.journalNumber,
        journalDate: journal.journalDate,
        description: journal.description,
      },
    })),
  ];

  return approvalRequests;
}

export default async function ApprovalsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  // Get user's active organization
  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
      // Assuming ADMIN or OWNER can approve
      role: {
        in: ["ADMIN", "OWNER"],
      },
    },
    include: {
      organization: true,
    },
  });

  if (!membership) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold">Access Denied</h2>
          <p className="text-muted-foreground mt-2">
            You need ADMIN or OWNER role to access approvals.
          </p>
        </div>
      </div>
    );
  }

  const approvalRequests = await getApprovalRequests(membership.organizationId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Approvals Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Review and approve pending requests across all ERP modules
        </p>
      </div>

      <Suspense fallback={<div>Loading approvals...</div>}>
        <ApprovalsClient
          initialRequests={approvalRequests}
          organizationId={membership.organizationId}
        />
      </Suspense>
    </div>
  );
}
