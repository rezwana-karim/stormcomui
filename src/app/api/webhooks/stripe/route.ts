// src/app/api/webhooks/stripe/route.ts
// Stripe Webhook Handler with Signature Verification
// Processes checkout.session.completed, payment_intent.succeeded, payment_intent.payment_failed, charge.refunded events

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";

// ============================================================================
// STRIPE INITIALIZATION
// ============================================================================

// Validate Stripe environment variables
// Note: These checks happen at module load time to fail fast in production
// For build environments where Stripe keys aren't needed, these can be dummy values
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

// Create Stripe instance (will be null if key is missing)
let stripe: Stripe | null = null;

if (stripeSecretKey && stripeSecretKey !== 'sk_test_...') {
  try {
    stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2025-11-17.clover",
    });
  } catch (error) {
    console.error("Failed to initialize Stripe:", error);
  }
}

// ============================================================================
// WEBHOOK HANDLER
// ============================================================================

export async function POST(request: NextRequest) {
  // Runtime validation - fail if Stripe is not configured
  if (!stripe) {
    console.error("[Stripe Webhook] Stripe not initialized - missing STRIPE_SECRET_KEY");
    return NextResponse.json(
      { error: "Payment processing not configured" },
      { status: 503 }
    );
  }

  if (!stripeWebhookSecret || stripeWebhookSecret === 'whsec_...') {
    console.error("[Stripe Webhook] Missing or invalid STRIPE_WEBHOOK_SECRET");
    return NextResponse.json(
      { error: "Webhook processing not configured" },
      { status: 503 }
    );
  }

  try {
    // Get raw body for signature verification
    const body = await request.text();
    const headersList = await headers();
    const signature = headersList.get("stripe-signature");

    if (!signature) {
      console.error("[Stripe Webhook] No signature provided");
      return NextResponse.json(
        { error: "No signature provided" },
        { status: 400 }
      );
    }

    // Verify webhook signature
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(body, signature, stripeWebhookSecret!);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      console.error("[Stripe Webhook] Signature verification failed:", errorMessage);
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 400 }
      );
    }

    console.log(`[Stripe Webhook] Received event: ${event.type}`);

    // Handle specific event types
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutCompleted(session);
        break;
      }

      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentSucceeded(paymentIntent);
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentFailed(paymentIntent);
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        await handleChargeRefunded(charge);
        break;
      }

      default:
        console.log(`[Stripe Webhook] Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[Stripe Webhook] Processing error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

// ============================================================================
// EVENT HANDLERS
// ============================================================================

/**
 * Handle checkout.session.completed event
 * - Updates payment attempt to SUCCESS
 * - Updates order status to PAID
 * - Creates audit log entry
 */
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const orderId = session.client_reference_id || session.metadata?.orderId;
  
  if (!orderId) {
    console.error("[Stripe Webhook] No orderId in session metadata");
    return;
  }

  const paymentIntentId = session.payment_intent as string;

  console.log(`[Stripe Webhook] Processing checkout.session.completed for order ${orderId}`);

  try {
    // Check current order status to prevent duplicate processing
    const currentOrder = await prisma.order.findUnique({
      where: { id: orderId },
      select: { status: true, storeId: true },
    });

    if (!currentOrder) {
      console.error(`[Stripe Webhook] Order not found: ${orderId}`);
      return;
    }

    if (currentOrder.status === "PAID") {
      console.log(`[Stripe Webhook] Order ${orderId} already marked as PAID, skipping duplicate webhook`);
      return;
    }

    // Update payment attempt to SUCCESS (match by sessionId or payment_intent)
    const updateResult = await prisma.paymentAttempt.updateMany({
      where: {
        orderId,
        OR: [
          { externalId: paymentIntentId },
          { externalId: session.id },
        ],
      },
      data: {
        status: "SUCCESS",
        processedAt: new Date(),
        externalId: paymentIntentId, // Update to payment_intent ID
        metadata: JSON.stringify({
          sessionId: session.id,
          paymentStatus: session.payment_status,
          amountTotal: session.amount_total,
        }),
      },
    });

    if (updateResult.count === 0) {
      console.error(`[Stripe Webhook] No payment attempt found for order ${orderId}`);
      return;
    }

    // Update order status to PAID
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "PAID",
        paymentStatus: "PAID",
        paidAt: new Date(),
        stripePaymentIntentId: paymentIntentId,
      },
    });

    // Create audit log entry with storeId
    await prisma.auditLog.create({
      data: {
        storeId: currentOrder.storeId,
        action: "PAYMENT_COMPLETED",
        entityType: "Order",
        entityId: orderId,
        changes: JSON.stringify({ 
          paymentIntentId, 
          amount: session.amount_total,
          currency: session.currency,
        }),
      },
    });

    console.log(`[Stripe Webhook] Payment completed for order ${orderId}`);
  } catch (error) {
    console.error(`[Stripe Webhook] Error processing checkout.session.completed for order ${orderId}:`, error);
    throw error;
  }
}

/**
 * Handle payment_intent.succeeded event
 * - Updates payment attempt to SUCCESS
 */
async function handlePaymentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const orderId = paymentIntent.metadata?.orderId;
  
  if (!orderId) {
    console.log("[Stripe Webhook] No orderId in payment_intent metadata");
    return;
  }

  console.log(`[Stripe Webhook] Processing payment_intent.succeeded for order ${orderId}`);

  try {
    await prisma.paymentAttempt.updateMany({
      where: {
        orderId,
        externalId: paymentIntent.id,
      },
      data: {
        status: "SUCCESS",
        processedAt: new Date(),
        metadata: JSON.stringify({
          amount: paymentIntent.amount,
          currency: paymentIntent.currency,
          status: paymentIntent.status,
        }),
      },
    });

    console.log(`[Stripe Webhook] Payment succeeded for order ${orderId}`);
  } catch (error) {
    console.error(`[Stripe Webhook] Error processing payment_intent.succeeded for order ${orderId}:`, error);
    throw error;
  }
}

/**
 * Handle payment_intent.payment_failed event
 * - Updates payment attempt to FAILED
 * - Records error code and message
 */
async function handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
  const orderId = paymentIntent.metadata?.orderId;
  
  if (!orderId) {
    console.log("[Stripe Webhook] No orderId in payment_intent metadata");
    return;
  }

  const errorCode = paymentIntent.last_payment_error?.code || "unknown_error";
  const errorMessage = paymentIntent.last_payment_error?.message || "Payment failed";

  console.log(`[Stripe Webhook] Processing payment_intent.payment_failed for order ${orderId}`);

  try {
    await prisma.paymentAttempt.updateMany({
      where: {
        orderId,
        externalId: paymentIntent.id,
      },
      data: {
        status: "FAILED",
        errorCode,
        errorMessage,
        processedAt: new Date(),
      },
    });

    // Update order status
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "PAYMENT_FAILED",
        paymentStatus: "FAILED",
      },
    });

    console.error(`[Stripe Webhook] Payment failed for order ${orderId}: ${errorMessage}`);
  } catch (error) {
    console.error(`[Stripe Webhook] Error processing payment_intent.payment_failed for order ${orderId}:`, error);
    throw error;
  }
}

/**
 * Handle charge.refunded event
 * - Updates refund record to COMPLETED
 */
async function handleChargeRefunded(charge: Stripe.Charge) {
  const paymentIntentId = charge.payment_intent as string;

  console.log(`[Stripe Webhook] Processing charge.refunded for payment_intent ${paymentIntentId}`);

  try {
    // Find refund record by payment intent
    const refund = await prisma.refund.findFirst({
      where: {
        paymentAttempt: {
          externalId: paymentIntentId,
        },
        status: "PENDING",
      },
      include: {
        order: {
          select: {
            id: true,
            storeId: true,
            orderNumber: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (refund) {
      await prisma.refund.update({
        where: { id: refund.id },
        data: {
          status: "COMPLETED",
          processedAt: new Date(),
        },
      });

      // Create audit log for refund completion
      await prisma.auditLog.create({
        data: {
          storeId: refund.order.storeId,
          action: "REFUND_COMPLETED",
          entityType: "Order",
          entityId: refund.order.id,
          changes: JSON.stringify({
            refundId: refund.id,
            amount: refund.amount,
            paymentIntentId,
          }),
        },
      });

      console.log(`[Stripe Webhook] Refund completed: ${refund.id} for order ${refund.order.orderNumber}`);
    } else {
      console.log(`[Stripe Webhook] No pending refund found for payment_intent ${paymentIntentId}`);
    }
  } catch (error) {
    console.error(`[Stripe Webhook] Error processing charge.refunded for payment_intent ${paymentIntentId}:`, error);
    throw error;
  }
}
