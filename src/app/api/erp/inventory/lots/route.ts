import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { ErpLotStatus } from "@prisma/client";

const lotSchema = z.object({
  itemId: z.string(),
  lotNumber: z.string(),
  manufacturingDate: z.string().transform((val) => new Date(val)).optional(),
  expiryDate: z.string().transform((val) => new Date(val)),
  status: z.enum(["QUARANTINE", "RELEASED", "REJECTED"]).default("QUARANTINE"),
});

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") as ErpLotStatus | null;

    const lots = await prisma.erpLot.findMany({
      where: {
        organizationId: membership.organizationId,
        ...(status && { status }),
      },
      include: {
        item: { select: { name: true, sku: true } },
        stockBalances: {
          select: {
            quantity: true,
            warehouse: { select: { name: true } },
          },
        },
      },
      orderBy: { expiryDate: "asc" },
    });

    return NextResponse.json(lots);
  } catch (error) {
    console.error("[LOTS_GET]", error);
    return NextResponse.json({ error: "Failed to fetch lots" }, { status: 500 });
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
    const validated = lotSchema.parse(body);

    const lot = await prisma.erpLot.create({
      data: {
        organizationId: membership.organizationId,
        itemId: validated.itemId,
        lotNumber: validated.lotNumber,
        manufactureDate: validated.manufacturingDate,
        expiryDate: validated.expiryDate,
        status: validated.status,
      },
      include: {
        item: true,
      },
    });

    return NextResponse.json(lot, { status: 201 });
  } catch (error) {
    console.error("[LOTS_POST]", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create lot" }, { status: 500 });
  }
}
