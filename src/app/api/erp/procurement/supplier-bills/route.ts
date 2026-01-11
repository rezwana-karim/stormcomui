import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { ErpInvoiceStatus } from "@prisma/client";

const supplierBillSchema = z.object({
  supplierId: z.string(),
  grnId: z.string().optional(),
  billNumber: z.string(),
  billDate: z.string().transform((val) => new Date(val)),
  dueDate: z.string().transform((val) => new Date(val)),
  totalAmount: z.number().positive(),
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
    const status = searchParams.get("status") as ErpInvoiceStatus | null;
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
        billNumber: validated.billNumber,
        billDate: validated.billDate,
        dueDate: validated.dueDate,
        totalAmount: validated.totalAmount,
        paidAmount: 0,
        status: "OPEN",
      },
      include: {
        supplier: true,
        grn: true,
      },
    });

    // Create AP invoice entry
    await prisma.erpAPInvoice.create({
      data: {
        organizationId: membership.organizationId,
        supplierId: validated.supplierId,
        supplierName: bill.supplier.name,
        invoiceNumber: validated.billNumber,
        invoiceDate: validated.billDate,
        dueDate: validated.dueDate,
        totalAmount: validated.totalAmount,
        paidAmount: 0,
        status: "OPEN",
      },
    });

    return NextResponse.json(bill, { status: 201 });
  } catch (error) {
    console.error("[SUPPLIER_BILLS_POST]", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to create supplier bill" },
      { status: 500 }
    );
  }
}
