import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const approveSchema = z.object({
  status: z.enum(["RELEASED", "REJECTED"]),
  notes: z.string().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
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

    const body = await request.json();
    const validated = approveSchema.parse(body);

    // Update lot status in transaction
    const result = await prisma.$transaction(async (tx) => {
      const lot = await tx.erpLot.update({
        where: {
          id: params.id,
          organizationId: membership.organizationId,
        },
        data: {
          status: validated.status,
        },
        include: {
          item: true,
          stockBalances: true,
        },
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: `LOT_${validated.status}`,
          entityType: "ErpLot",
          entityId: lot.id,
          organizationId: membership.organizationId,
          details: JSON.stringify({
            lotNumber: lot.lotNumber,
            itemId: lot.itemId,
            status: validated.status,
            notes: validated.notes,
          }),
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
              transactionType: "RELEASE",
              quantity: 0, // Status change only, no qty movement
              referenceType: "LOT_RELEASE",
              referenceId: lot.id,
              transactionDate: new Date(),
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
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to approve/reject lot" },
      { status: 500 }
    );
  }
}
