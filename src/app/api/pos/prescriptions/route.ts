import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { PosPrescriptionStatus } from "@prisma/client";

const prescriptionSchema = z.object({
  storeId: z.string(),
  customerName: z.string(),
  customerPhone: z.string().optional(),
  customerId: z.string().optional(),
  prescribedBy: z.string(), // Doctor name
  prescriberLicense: z.string().optional(),
  prescriptionDate: z.string().transform((val) => new Date(val)),
  expiryDate: z.string().transform((val) => new Date(val)),
  medicationDetails: z.string(), // JSON array
  diagnosis: z.string().optional(),
  notes: z.string().optional(),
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
    const status = searchParams.get("status") as PosPrescriptionStatus | null;

    const prescriptions = await prisma.posPrescription.findMany({
      where: {
        organizationId: membership.organizationId,
        ...(status && { status }),
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(prescriptions);
  } catch (error) {
    console.error("[PRESCRIPTIONS_GET]", error);
    return NextResponse.json({ error: "Failed to fetch prescriptions" }, { status: 500 });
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
    const validated = prescriptionSchema.parse(body);

    const prescription = await prisma.posPrescription.create({
      data: {
        organizationId: membership.organizationId,
        storeId: validated.storeId,
        customerName: validated.customerName,
        customerPhone: validated.customerPhone,
        customerId: validated.customerId,
        prescriptionNumber: `RX-${Date.now().toString().slice(-8)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        prescribedBy: validated.prescribedBy,
        prescriberLicense: validated.prescriberLicense,
        prescriptionDate: validated.prescriptionDate,
        expiryDate: validated.expiryDate,
        medicationDetails: validated.medicationDetails,
        diagnosis: validated.diagnosis,
        notes: validated.notes,
        status: "PENDING", // Requires pharmacist verification
      },
    });

    return NextResponse.json(prescription, { status: 201 });
  } catch (error) {
    console.error("[PRESCRIPTIONS_POST]", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create prescription" }, { status: 500 });
  }
}
