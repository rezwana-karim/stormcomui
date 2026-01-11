import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const adjustmentLineSchema = z.object({
  itemId: z.string(),
  lotId: z.string(),
  quantityDelta: z.number(),
  unitCost: z.number().default(0),
});

const adjustmentSchema = z.object({
  adjustmentDate: z.string().transform((val) => new Date(val)),
  notes: z.string().optional(),
  lines: z.array(adjustmentLineSchema).min(1),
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
    const totalAdjustment = validated.lines.reduce((sum, line) => sum + Math.abs(line.quantityDelta), 0);
    const requiresApproval = totalAdjustment > 100; // Threshold

    const adjustment = await prisma.erpInventoryAdjustment.create({
      data: {
        organizationId: membership.organizationId,
        adjustmentNumber: `ADJ-${Date.now().toString().slice(-8)}`,
        adjustmentDate: validated.adjustmentDate,
        status: requiresApproval ? "DRAFT" : "POSTED",
        notes: validated.notes,
        lines: {
          create: validated.lines.map((line) => ({
            itemId: line.itemId,
            lotId: line.lotId,
            quantityDelta: line.quantityDelta,
            unitCost: line.unitCost,
          })),
        },
      },
      include: {
        lines: {
          include: {
            item: true,
            lot: true,
          },
        },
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
