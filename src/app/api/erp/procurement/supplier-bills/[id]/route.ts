import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export async function GET(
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
      return NextResponse.json(
        { error: "No organization found" },
        { status: 403 }
      );
    }

    const bill = await prisma.erpSupplierBill.findFirst({
      where: {
        id: params.id,
        organizationId: membership.organizationId,
      },
      include: {
        supplier: true,
        grn: {
          include: {
            lines: {
              include: {
                item: true,
                lot: true,
              },
            },
          },
        },
        purchaseOrder: {
          include: {
            lines: {
              include: {
                item: true,
              },
            },
          },
        },
      },
    });

    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    return NextResponse.json(bill);
  } catch (error) {
    console.error("[SUPPLIER_BILL_GET]", error);
    return NextResponse.json(
      { error: "Failed to fetch supplier bill" },
      { status: 500 }
    );
  }
}

const updateSchema = z.object({
  billNumber: z.string().optional(),
  billDate: z.string().transform((val) => new Date(val)).optional(),
  dueDate: z.string().transform((val) => new Date(val)).optional(),
  amount: z.number().positive().optional(),
  taxAmount: z.number().min(0).optional(),
  notes: z.string().optional(),
});

export async function PUT(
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
      return NextResponse.json(
        { error: "No organization found" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validated = updateSchema.parse(body);

    const bill = await prisma.erpSupplierBill.update({
      where: {
        id: params.id,
        organizationId: membership.organizationId,
      },
      data: {
        ...validated,
        ...(validated.amount &&
          validated.taxAmount && {
            totalAmount: validated.amount + validated.taxAmount,
          }),
      },
      include: {
        supplier: true,
        grn: true,
        purchaseOrder: true,
      },
    });

    return NextResponse.json(bill);
  } catch (error) {
    console.error("[SUPPLIER_BILL_PUT]", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to update supplier bill" },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
      return NextResponse.json(
        { error: "No organization found" },
        { status: 403 }
      );
    }

    await prisma.erpSupplierBill.delete({
      where: {
        id: params.id,
        organizationId: membership.organizationId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[SUPPLIER_BILL_DELETE]", error);
    return NextResponse.json(
      { error: "Failed to delete supplier bill" },
      { status: 500 }
    );
  }
}
