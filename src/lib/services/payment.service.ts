// src/lib/services/payment.service.ts
// Stripe Payment Service with Checkout Session Creation and Refund Processing
// Implements Phase 1: Stripe Payment Integration requirements

import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

// ============================================================================
// STRIPE INITIALIZATION
// ============================================================================

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not defined in environment variables");
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-11-17.clover",
  typescript: true,
});

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

export interface CreateCheckoutSessionParams {
  orderId: string;
  storeId: string;
  successUrl: string;
  cancelUrl: string;
}

export interface ProcessRefundParams {
  orderId: string;
  amount: number;
  reason?: string;
  idempotencyKey: string;
}

// ============================================================================
// PAYMENT SERVICE
// ============================================================================

export class PaymentService {
  /**
   * Create Stripe Checkout Session
   * - Fetches order with items and customer details
   * - Creates line items with product data
   * - Supports multi-currency (USD, BDT, EUR, GBP, etc.)
   * - Creates pending payment attempt record
   * - Returns sessionId and sessionUrl for redirect
   */
  async createCheckoutSession(params: CreateCheckoutSessionParams) {
    const { orderId, storeId, successUrl, cancelUrl } = params;

    // Fetch order with items, store, and customer details
    const order = await prisma.order.findFirst({
      where: { id: orderId, storeId },
      include: {
        items: true,
        store: { 
          select: { 
            name: true, 
            currency: true, 
            stripeAccountId: true,
            stripeSecretKey: true 
          } 
        },
        customer: { select: { email: true } },
      },
    });

    if (!order) {
      throw new Error(`Order not found: ${orderId}`);
    }

    // Verify order belongs to the specified store
    if (order.storeId !== storeId) {
      throw new Error(`Order ${orderId} does not belong to store ${storeId}`);
    }

    // Create line items for Stripe Checkout
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = order.items.map((item) => ({
      price_data: {
        currency: (order.store.currency || "usd").toLowerCase(),
        product_data: {
          name: item.productName,
          description: item.variantName || undefined,
          images: item.image ? [item.image] : undefined,
        },
        unit_amount: Math.round(item.price * 100), // Convert to smallest currency unit (cents, paisa)
      },
      quantity: item.quantity,
    }));

    // Prepare Stripe session options
    const sessionOptions: Stripe.Checkout.SessionCreateParams = {
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: orderId,
      customer_email: order.customer?.email || order.customerEmail || undefined,
      metadata: {
        orderId,
        storeId,
        orderNumber: order.orderNumber,
      },
    };

    // Create checkout session with appropriate Stripe instance
    let session: Stripe.Checkout.Session;
    
    if (order.store.stripeSecretKey && order.store.stripeAccountId) {
      // Use store-specific Stripe instance for Stripe Connect
      const storeStripe = new Stripe(order.store.stripeSecretKey, {
        apiVersion: "2025-11-17.clover",
        typescript: true,
      });
      session = await storeStripe.checkout.sessions.create(sessionOptions);
    } else {
      // Use platform Stripe instance
      session = await stripe.checkout.sessions.create(sessionOptions);
    }

    // Create pending payment attempt record
    await prisma.paymentAttempt.create({
      data: {
        orderId,
        storeId,
        provider: "STRIPE",
        amount: order.totalAmount,
        currency: order.store.currency || "USD",
        status: "PENDING",
        externalId: session.payment_intent as string,
        metadata: JSON.stringify({
          sessionId: session.id,
          sessionUrl: session.url,
        }),
      },
    });

    return {
      sessionId: session.id,
      sessionUrl: session.url,
    };
  }

  /**
   * Process Refund
   * - Validates order has successful payment
   * - Checks refundable balance
   * - Creates Stripe refund with idempotency key
   * - Creates refund record
   * - Updates order status if fully refunded
   * - Restores inventory on full refund
   */
  async processRefund(params: ProcessRefundParams) {
    const { orderId, amount, reason, idempotencyKey } = params;

    // Fetch order with payment attempts, refunds, items, and store details
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        paymentAttempts: {
          where: { status: "SUCCESS" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        refunds: true,
        items: {
          include: {
            product: { select: { id: true, inventoryQty: true } },
          },
        },
        store: { 
          select: { 
            stripeAccountId: true,
            stripeSecretKey: true 
          } 
        },
      },
    });

    if (!order) {
      throw new Error(`Order not found: ${orderId}`);
    }

    if (order.paymentAttempts.length === 0) {
      throw new Error(`No successful payment found for order ${orderId}`);
    }

    const paymentAttempt = order.paymentAttempts[0];

    // Calculate refundable balance
    const totalRefunded = order.refunds.reduce(
      (sum, r) => sum + (r.status === "COMPLETED" ? r.amount : 0), 
      0
    );
    const refundableBalance = order.totalAmount - totalRefunded;

    if (amount > refundableBalance) {
      throw new Error(
        `Cannot refund ${amount}. Available balance: ${refundableBalance}`
      );
    }

    // Determine Stripe refund reason
    let stripeReason: Stripe.RefundCreateParams.Reason | undefined;
    if (reason === "REQUESTED_BY_CUSTOMER") {
      stripeReason = "requested_by_customer";
    } else if (reason === "DUPLICATE") {
      stripeReason = "duplicate";
    } else if (reason === "FRAUDULENT") {
      stripeReason = "fraudulent";
    }

    // Prepare refund options
    const refundOptions: Stripe.RefundCreateParams = {
      payment_intent: paymentAttempt.externalId!,
      amount: Math.round(amount * 100), // Convert to smallest currency unit
      reason: stripeReason,
      metadata: {
        orderId,
        orderNumber: order.orderNumber,
      },
    };

    const requestOptions: Stripe.RequestOptions = {
      idempotencyKey,
    };

    if (order.store.stripeAccountId) {
      requestOptions.stripeAccount = order.store.stripeAccountId;
    }

    // Process refund with Stripe
    let refund: Stripe.Refund;
    
    if (order.store.stripeSecretKey && order.store.stripeAccountId) {
      // Use store-specific Stripe instance
      const storeStripe = new Stripe(order.store.stripeSecretKey, {
        apiVersion: "2025-11-17.clover",
        typescript: true,
      });
      refund = await storeStripe.refunds.create(refundOptions, requestOptions);
    } else {
      // Use platform Stripe instance
      refund = await stripe.refunds.create(refundOptions, requestOptions);
    }

    // Create refund record in database
    const refundRecord = await prisma.refund.create({
      data: {
        orderId,
        storeId: order.storeId,
        paymentAttemptId: paymentAttempt.id,
        amount,
        status: refund.status === "succeeded" ? "COMPLETED" : "PENDING",
        externalId: refund.id,
        reason,
        processedAt: refund.status === "succeeded" ? new Date() : null,
      },
    });

    // Update order status and restore inventory if fully refunded
    if (amount === refundableBalance) {
      await prisma.$transaction(async (tx) => {
        // Update order status to REFUNDED
        await tx.order.update({
          where: { id: orderId },
          data: { 
            status: "REFUNDED",
            refundedAmount: order.totalAmount,
          },
        });

        // Restore inventory for each order item
        for (const item of order.items) {
          if (item.product) {
            await tx.product.update({
              where: { id: item.product.id },
              data: { inventoryQty: { increment: item.quantity } },
            });
          }
        }
      });
    }

    return refundRecord;
  }

  /**
   * Get Payment Intent
   * - Retrieves Stripe payment intent by ID
   * - Supports Stripe Connect with account ID
   */
  async getPaymentIntent(paymentIntentId: string, stripeAccountId?: string) {
    const options = stripeAccountId 
      ? { stripeAccount: stripeAccountId } 
      : undefined;
    
    return stripe.paymentIntents.retrieve(paymentIntentId, options);
  }
}

// Singleton instance
export const paymentService = new PaymentService();
