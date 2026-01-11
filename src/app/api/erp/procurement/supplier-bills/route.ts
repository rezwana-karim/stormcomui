import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const supplierBillSchema = z.object({
  supplierId: z.string(),
  grnId: z.string().optional(),
  poId: z.string().optional(),
  billNumber: z.string(),
  billDate: z.string().transform((val) => new Date(val)),
  dueDate: z.string().transform((val) => new Date(val)),
  amount: z.number().positive(),
  taxAmount: z.number().min(0).default(0),
  notes: z.string().optional(),
});

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's organization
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

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const supplierId = searchParams.get("supplierId");

    const bills = await prisma.erpSupplierBill.findMany({
      where: {
        organizationId: membership.organizationId,
        ...(status && { status }),
        ...(supplierId && { supplierId }),
      },
      include: {
        supplier: {
          select: { name: true, code: true },
        },
        grn: {
          select: { grnNumber: true },
        },
        purchaseOrder: {
          select: { poNumber: true },
        },
      },
      orderBy: { billDate: "desc" },
    });

    return NextResponse.json(bills);
  } catch (error) {
    console.error("[SUPPLIER_BILLS_GET]", error);
    return NextResponse.json(
      { error: "Failed to fetch supplier bills" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's organization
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
    const validated = supplierBillSchema.parse(body);

    // Create supplier bill
    const bill = await prisma.erpSupplierBill.create({
      data: {
        organizationId: membership.organizationId,
        supplierId: validated.supplierId,
        grnId: validated.grnId,
        poId: validated.poId,
        billNumber: validated.billNumber,
        billDate: validated.billDate,
        dueDate: validated.dueDate,
        amount: validated.amount,
        taxAmount: validated.taxAmount,
        totalAmount: validated.amount + validated.taxAmount,
        status: "OPEN",
        notes: validated.notes,
      },
      include: {
        supplier: true,
        grn: true,
        purchaseOrder: true,
      },
    });

    // Create AP invoice entry
    await prisma.erpAPInvoice.create({
      data: {
        organizationId: membership.organizationId,
        supplierId: validated.supplierId,
        invoiceNumber: validated.billNumber,
        invoiceDate: validated.billDate,
        dueDate: validated.dueDate,
        totalAmount: validated.amount + validated.taxAmount,
        paidAmount: 0,
        status: "OPEN",
      },
    });

    return NextResponse.json(bill, { status: 201 });
  } catch (error) {
    console.error("[SUPPLIER_BILLS_POST]", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to create supplier bill" },
      { status: 500 }
    );
  }
}
