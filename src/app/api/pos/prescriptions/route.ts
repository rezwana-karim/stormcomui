import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const prescriptionSchema = z.object({
  customerId: z.string(),
  prescribedBy: z.string(), // Doctor name
  medication: z.string(),
  dosage: z.string(),
  instructions: z.string(),
  refillsAllowed: z.number().int().min(0).default(0),
  validUntil: z.string().transform((val) => new Date(val)),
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
    const status = searchParams.get("status");

    const prescriptions = await prisma.posPrescription.findMany({
      where: {
        organizationId: membership.organizationId,
        ...(status && { status }),
      },
      include: {
        customer: {
          select: { firstName: true, lastName: true, email: true },
        },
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
        customerId: validated.customerId,
        prescriptionNumber: `RX-${Date.now().toString().slice(-8)}`,
        prescribedBy: validated.prescribedBy,
        medication: validated.medication,
        dosage: validated.dosage,
        instructions: validated.instructions,
        refillsAllowed: validated.refillsAllowed,
        refillsUsed: 0,
        validUntil: validated.validUntil,
        status: "PENDING", // Requires pharmacist verification
      },
      include: {
        customer: true,
      },
    });

    return NextResponse.json(prescription, { status: 201 });
  } catch (error) {
    console.error("[PRESCRIPTIONS_POST]", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create prescription" }, { status: 500 });
  }
}
