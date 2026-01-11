import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const shipmentLineSchema = z.object({
  soLineId: z.string(),
  itemId: z.string(),
  lotId: z.string(),
  quantity: z.number().positive(),
  unitCost: z.number().default(0),
});

const shipmentSchema = z.object({
  salesOrderId: z.string(),
  warehouseId: z.string(),
  shipDate: z.string().transform((val) => new Date(val)).optional(),
  lines: z.array(shipmentLineSchema),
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

    const shipments = await prisma.erpShipment.findMany({
      where: {
        organizationId: membership.organizationId,
      },
      include: {
        salesOrder: { select: { soNumber: true, customerName: true } },
        warehouse: { select: { name: true } },
        lines: {
          include: {
            item: { select: { name: true, sku: true } },
            lot: { select: { lotNumber: true } },
          },
        },
      },
      orderBy: { shipDate: "desc" },
    });

    return NextResponse.json(shipments);
  } catch (error) {
    console.error("[SHIPMENTS_GET]", error);
    return NextResponse.json({ error: "Failed to fetch shipments" }, { status: 500 });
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
    const validated = shipmentSchema.parse(body);

    // Calculate total value from lines
    const totalValue = validated.lines.reduce(
      (sum, line) => sum + line.quantity * line.unitCost,
      0
    );

    const shipment = await prisma.erpShipment.create({
      data: {
        organizationId: membership.organizationId,
        shipmentNumber: `SHIP-${Date.now().toString().slice(-8)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        salesOrderId: validated.salesOrderId,
        warehouseId: validated.warehouseId,
        shipDate: validated.shipDate || new Date(),
        totalValue,
        status: "DRAFT",
        lines: {
          create: validated.lines.map((line) => ({
            soLineId: line.soLineId,
            itemId: line.itemId,
            lotId: line.lotId,
            quantity: line.quantity,
            unitCost: line.unitCost,
          })),
        },
      },
      include: {
        lines: true,
        salesOrder: true,
        warehouse: true,
      },
    });

    return NextResponse.json(shipment, { status: 201 });
  } catch (error) {
    console.error("[SHIPMENTS_POST]", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create shipment" }, { status: 500 });
  }
}
