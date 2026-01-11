import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { ErpLotStatus } from "@prisma/client";

const approveSchema = z.object({
  status: z.enum(["RELEASED", "REJECTED"]),
  notes: z.string().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id },
      select: { organizationId: true },
    });

    if (!membership) {
      return NextResponse.json({ error: "No organization found" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const validated = approveSchema.parse(body);

    // Update lot status in transaction
    const result = await prisma.$transaction(async (tx) => {
      const lot = await tx.erpLot.update({
        where: {
          id,
          organizationId: membership.organizationId,
        },
        data: {
          status: validated.status as ErpLotStatus,
          qaApprovedBy: validated.status === "RELEASED" ? session.user.id : null,
          qaApprovedAt: validated.status === "RELEASED" ? new Date() : null,
        },
        include: {
          item: true,
          stockBalances: true,
        },
      });

      // If releasing from quarantine, create ledger entry
      if (validated.status === "RELEASED") {
        for (const balance of lot.stockBalances) {
          await tx.erpInventoryLedger.create({
            data: {
              organizationId: membership.organizationId,
              itemId: lot.itemId,
              lotId: lot.id,
              warehouseId: balance.warehouseId,
              transactionType: "QUARANTINE",
              quantityDelta: 0, // Status change only, no qty movement
              unitCost: 0,
              totalValue: 0,
              sourceType: "LOT_RELEASE",
              sourceId: lot.id,
              userId: session.user.id,
              notes: validated.notes,
            },
          });
        }
      }

      return lot;
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[LOT_APPROVE]", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to approve/reject lot" },
      { status: 500 }
    );
  }
}
