import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const adjustmentSchema = z.object({
  itemId: z.string(),
  lotId: z.string(),
  warehouseId: z.string(),
  locationId: z.string().optional(),
  quantityDelta: z.number(),
  unitCost: z.number(),
  reason: z.string(),
  notes: z.string().optional(),
  adjustmentDate: z.string().transform((val) => new Date(val)).optional(),
});

export async function GET(_request: Request) {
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

    const adjustments = await prisma.erpInventoryAdjustment.findMany({
      where: {
        organizationId: membership.organizationId,
      },
      include: {
        lines: {
          include: {
            item: { select: { name: true, sku: true } },
            lot: { select: { lotNumber: true } },
          },
        },
      },
      orderBy: { adjustmentDate: "desc" },
    });

    return NextResponse.json(adjustments);
  } catch (error) {
    console.error("[ADJUSTMENTS_GET]", error);
    return NextResponse.json({ error: "Failed to fetch adjustments" }, { status: 500 });
  }
}

export async function POST(request: Request) {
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
    const validated = adjustmentSchema.parse(body);

    // Check if approval is required (e.g., large adjustments)
    const requiresApproval = Math.abs(validated.quantityDelta) > 100; // Threshold

    const adjustment = await prisma.erpInventoryAdjustment.create({
      data: {
        organizationId: membership.organizationId,
        adjustmentNumber: `ADJ-${Date.now().toString().slice(-8)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        adjustmentDate: validated.adjustmentDate || new Date(),
        itemId: validated.itemId,
        lotId: validated.lotId,
        warehouseId: validated.warehouseId,
        locationId: validated.locationId,
        quantityDelta: validated.quantityDelta,
        unitCost: validated.unitCost,
        reason: validated.reason,
        notes: validated.notes,
        status: requiresApproval ? "DRAFT" : "POSTED",
        createdBy: session.user.id,
      },
    });

    return NextResponse.json(adjustment, { status: 201 });
  } catch (error) {
    console.error("[ADJUSTMENTS_POST]", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create adjustment" }, { status: 500 });
  }
}
