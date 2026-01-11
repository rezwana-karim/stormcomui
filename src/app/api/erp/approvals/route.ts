/**
 * Approvals API Route
 * 
 * Handles approval/rejection actions for:
 * - LOT_RELEASE: Quality approval for lots
 * - ADJUSTMENT: Inventory adjustment approvals
 * - JOURNAL_POST: GL journal posting approvals
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const organizationId = searchParams.get("organizationId");

    if (!organizationId) {
      return NextResponse.json(
        { error: "organizationId is required" },
        { status: 400 }
      );
    }

    // Verify user has access to organization
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        organizationId,
        role: {
          in: ["ADMIN", "OWNER"],
        },
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "Access denied - requires ADMIN or OWNER role" },
        { status: 403 }
      );
    }

    // Return pending approval counts
    const [pendingLots, pendingAdjustments, pendingJournals] = await Promise.all([
      prisma.erpLot.count({
        where: {
          organizationId,
          qaStatus: "PENDING",
        },
      }),
      prisma.erpInventoryAdjustment.count({
        where: {
          organizationId,
          status: "PENDING",
        },
      }),
      prisma.erpGLJournal.count({
        where: {
          organizationId,
          status: "DRAFT",
        },
      }),
    ]);

    return NextResponse.json({
      counts: {
        lotRelease: pendingLots,
        adjustment: pendingAdjustments,
        journalPost: pendingJournals,
        total: pendingLots + pendingAdjustments + pendingJournals,
      },
    });
  } catch (error) {
    console.error("Error fetching approval counts:", error);
    return NextResponse.json(
      { error: "Failed to fetch approval counts" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action, requestId, requestIds, comment, reason, organizationId } = body;

    if (!organizationId) {
      return NextResponse.json(
        { error: "organizationId is required" },
        { status: 400 }
      );
    }

    // Verify user has approval permission
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        organizationId,
        role: {
          in: ["ADMIN", "OWNER"],
        },
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "Access denied - requires ADMIN or OWNER role" },
        { status: 403 }
      );
    }

    // Handle bulk operations
    if (action === "bulk_approve" || action === "bulk_reject") {
      if (!requestIds || !Array.isArray(requestIds) || requestIds.length === 0) {
        return NextResponse.json(
          { error: "requestIds array is required for bulk operations" },
          { status: 400 }
        );
      }

      const results = await Promise.all(
        requestIds.map((id) =>
          processApproval(
            id,
            action === "bulk_approve" ? "approve" : "reject",
            organizationId,
            session.user.id,
            comment,
            reason
          )
        )
      );

      const successCount = results.filter((r) => r.success).length;

      return NextResponse.json({
        success: true,
        message: `${successCount} of ${requestIds.length} requests processed successfully`,
        results,
      });
    }

    // Handle single approval/rejection
    if (!requestId) {
      return NextResponse.json(
        { error: "requestId is required" },
        { status: 400 }
      );
    }

    if (action !== "approve" && action !== "reject") {
      return NextResponse.json(
        { error: "Invalid action - must be 'approve' or 'reject'" },
        { status: 400 }
      );
    }

    if (action === "reject" && !reason) {
      return NextResponse.json(
        { error: "Reason is required for rejection" },
        { status: 400 }
      );
    }

    const result = await processApproval(
      requestId,
      action,
      organizationId,
      session.user.id,
      comment,
      reason
    );

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      data: result.data,
    });
  } catch (error) {
    console.error("Error processing approval:", error);
    return NextResponse.json(
      { error: "Failed to process approval" },
      { status: 500 }
    );
  }
}

async function processApproval(
  requestId: string,
  action: "approve" | "reject",
  organizationId: string,
  userId: string,
  comment?: string,
  reason?: string
): Promise<{
  success: boolean;
  message?: string;
  error?: string;
  data?: any;
}> {
  try {
    // Determine entity type by checking which table has this ID
    const [lot, adjustment, journal] = await Promise.all([
      prisma.erpLot.findFirst({
        where: { id: requestId, organizationId },
      }),
      prisma.erpInventoryAdjustment.findFirst({
        where: { id: requestId, organizationId },
      }),
      prisma.erpGLJournal.findFirst({
        where: { id: requestId, organizationId },
      }),
    ]);

    if (lot) {
      // Approve/Reject Lot Release
      const newStatus = action === "approve" ? "APPROVED" : "REJECTED";
      const updatedLot = await prisma.erpLot.update({
        where: { id: requestId },
        data: {
          qaStatus: newStatus,
          qaApprovedBy: action === "approve" ? userId : null,
          qaApprovedAt: action === "approve" ? new Date() : null,
          qaRejectedBy: action === "reject" ? userId : null,
          qaRejectedAt: action === "reject" ? new Date() : null,
          qaRejectionReason: action === "reject" ? reason : null,
          qaComments: comment || null,
        },
      });

      return {
        success: true,
        message: `Lot ${lot.lotNumber} ${action === "approve" ? "approved" : "rejected"} successfully`,
        data: updatedLot,
      };
    }

    if (adjustment) {
      // Approve/Reject Inventory Adjustment
      const newStatus = action === "approve" ? "APPROVED" : "REJECTED";
      const updatedAdjustment = await prisma.erpInventoryAdjustment.update({
        where: { id: requestId },
        data: {
          status: newStatus,
          approvedBy: action === "approve" ? userId : null,
          approvedAt: action === "approve" ? new Date() : null,
          rejectedBy: action === "reject" ? userId : null,
          rejectedAt: action === "reject" ? new Date() : null,
          rejectionReason: action === "reject" ? reason : null,
        },
      });

      return {
        success: true,
        message: `Adjustment ${adjustment.adjustmentNumber} ${action === "approve" ? "approved" : "rejected"} successfully`,
        data: updatedAdjustment,
      };
    }

    if (journal) {
      // Approve/Reject GL Journal
      const newStatus = action === "approve" ? "POSTED" : "REJECTED";
      const updatedJournal = await prisma.erpGLJournal.update({
        where: { id: requestId },
        data: {
          status: newStatus,
          postedBy: action === "approve" ? userId : null,
          postedAt: action === "approve" ? new Date() : null,
        },
      });

      return {
        success: true,
        message: `Journal ${journal.journalNumber} ${action === "approve" ? "posted" : "rejected"} successfully`,
        data: updatedJournal,
      };
    }

    return {
      success: false,
      error: "Request not found or already processed",
    };
  } catch (error) {
    console.error("Error processing approval:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
