// src/app/api/payments/create-session/route.ts
// API Route for Creating Stripe Checkout Sessions
// Validates order ownership and creates payment session

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { paymentService } from "@/lib/services/payment.service";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// ============================================================================
// VALIDATION SCHEMA
// ============================================================================

const CreateSessionSchema = z.object({
  orderId: z.string().cuid("Invalid order ID format"),
});

// ============================================================================
// POST /api/payments/create-session
// ============================================================================

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const { orderId } = CreateSessionSchema.parse(body);

    // Verify order exists and user has access to the store
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        store: {
          organization: {
            memberships: {
              some: { userId: session.user.id },
            },
          },
        },
      },
      select: { 
        storeId: true,
        status: true,
        totalAmount: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found or access denied" },
        { status: 404 }
      );
    }

    // Check if order is in valid state for payment
    if (order.status === "PAID") {
      return NextResponse.json(
        { error: "Order has already been paid" },
        { status: 400 }
      );
    }

    if (order.status === "CANCELED" || order.status === "REFUNDED") {
      return NextResponse.json(
        { error: `Cannot process payment for ${order.status.toLowerCase()} order` },
        { status: 400 }
      );
    }

    // Build success and cancel URLs
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const successUrl = `${baseUrl}/store/${order.storeId}/orders/${orderId}/success`;
    const cancelUrl = `${baseUrl}/store/${order.storeId}/orders/${orderId}/cancel`;

    // Create Stripe checkout session
    const checkoutSession = await paymentService.createCheckoutSession({
      orderId,
      storeId: order.storeId,
      successUrl,
      cancelUrl,
    });

    return NextResponse.json({
      sessionId: checkoutSession.sessionId,
      sessionUrl: checkoutSession.sessionUrl,
    });
  } catch (error) {
    console.error("[Create Session] Error:", error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.issues },
        { status: 400 }
      );
    }

    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create payment session" },
      { status: 500 }
    );
  }
}
