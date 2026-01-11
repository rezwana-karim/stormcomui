import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const verifySchema = z.object({
  verified: z.boolean(),
  pharmacistNotes: z.string().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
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

    const { id } = await params;
    const body = await request.json();
    const validated = verifySchema.parse(body);

    const prescription = await prisma.posPrescription.update({
      where: {
        id,
        organizationId: membership.organizationId,
      },
      data: {
        status: validated.verified ? "VERIFIED" : "CANCELLED",
        pharmacistApprovedBy: session.user.id,
        pharmacistApprovedAt: new Date(),
        verificationNotes: validated.pharmacistNotes,
      },
    });

    // Create audit log (storeId based, not organizationId)
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: validated.verified ? "PRESCRIPTION_VERIFIED" : "PRESCRIPTION_REJECTED",
        entityType: "PosPrescription",
        entityId: prescription.id,
        storeId: prescription.storeId,
        changes: JSON.stringify({
          prescriptionNumber: prescription.prescriptionNumber,
          verified: validated.verified,
          notes: validated.pharmacistNotes,
        }),
      },
    });

    return NextResponse.json(prescription);
  } catch (error) {
    console.error("[PRESCRIPTION_VERIFY]", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to verify prescription" },
      { status: 500 }
    );
  }
}
