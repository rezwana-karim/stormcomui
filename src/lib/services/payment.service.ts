// src/lib/services/payment.service.ts
// Stripe Payment Service with Checkout Session Creation and Refund Processing
// Implements Phase 1: Stripe Payment Integration requirements

import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

// ============================================================================
// STRIPE INITIALIZATION
// ============================================================================

// Validate Stripe environment variables
// Note: For build environments where Stripe keys aren't needed, these can be dummy values
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

// Create Stripe instance (will be null if key is missing or is a placeholder)
let stripe: Stripe | null = null;

if (stripeSecretKey && stripeSecretKey !== 'sk_test_...') {
  try {
    stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2025-11-17.clover",
      typescript: true,
    });
  } catch (error) {
    console.error("Failed to initialize Stripe:", error);
  }
}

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

    // Runtime validation - fail if Stripe is not configured
    if (!stripe) {
      throw new Error("Stripe not initialized - STRIPE_SECRET_KEY is missing or invalid");
    }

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
    
    if (order.store.stripeAccountId) {
      // Use platform Stripe instance with stripeAccount for Stripe Connect
      session = await stripe.checkout.sessions.create(sessionOptions, {
        stripeAccount: order.store.stripeAccountId,
      });
    } else {
      // Use platform Stripe instance
      session = await stripe.checkout.sessions.create(sessionOptions);
    }

    // Create pending payment attempt record
    // Note: session.payment_intent may be null until checkout completes
    // Store session.id and update with payment_intent in webhook
    await prisma.paymentAttempt.create({
      data: {
        orderId,
        storeId,
        provider: "STRIPE",
        amount: order.totalAmount,
        currency: order.store.currency || "USD",
        status: "PENDING",
        externalId: session.id, // Store session ID initially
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

    // Runtime validation - fail if Stripe is not configured
    if (!stripe) {
      throw new Error("Stripe not initialized - STRIPE_SECRET_KEY is missing or invalid");
    }

    // Fetch order with payment attempts, refunds, items (with variants), and store details
    const order = await prisma.order.findFirst({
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
            product: {
              select: {
                id: true,
                inventoryQty: true,
                lowStockThreshold: true,
              },
            },
            variant: {
              select: {
                id: true,
                inventoryQty: true,
              },
            },
          },
        },
        store: { 
          select: { 
            stripeAccountId: true,
            id: true,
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
        `Refund amount exceeds available balance`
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

    // Create refund record with PENDING status BEFORE Stripe API call
    const refundRecord = await prisma.refund.create({
      data: {
        orderId,
        storeId: order.storeId,
        paymentAttemptId: paymentAttempt.id,
        amount,
        status: "PENDING",
        externalId: null,
        reason,
        processedAt: null,
      },
    });

    // Prepare refund options
    const refundOptions: Stripe.RefundCreateParams = {
      payment_intent: paymentAttempt.externalId!,
      amount: Math.round(amount * 100), // Convert to smallest currency unit (cents)
      // TODO: Add currency-aware conversion for zero-decimal (JPY, KRW) and three-decimal (KWD, BHD) currencies
      reason: stripeReason,
      metadata: {
        orderId,
        orderNumber: order.orderNumber,
        refundRecordId: refundRecord.id,
      },
    };

    const requestOptions: Stripe.RequestOptions = {
      idempotencyKey,
    };

    if (order.store.stripeAccountId) {
      requestOptions.stripeAccount = order.store.stripeAccountId;
    }

    // Process refund with Stripe (using platform instance with stripeAccount)
    const refund = await stripe.refunds.create(refundOptions, requestOptions);

    // Update refund record with Stripe refund ID
    await prisma.refund.update({
      where: { id: refundRecord.id },
      data: {
        externalId: refund.id,
        status: refund.status === "succeeded" ? "COMPLETED" : "PENDING",
        processedAt: refund.status === "succeeded" ? new Date() : null,
      },
    });

    // Update order status and restore inventory if fully refunded
    // Only if refund succeeded immediately (not pending)
    if (refund.status === "succeeded" && amount === refundableBalance) {
      await prisma.$transaction(async (tx) => {
        // Update order status to REFUNDED and increment refundedAmount
        await tx.order.update({
          where: { id: orderId },
          data: { 
            status: "REFUNDED",
            refundedAmount: { increment: amount },
          },
        });

        // Restore inventory for each order item with proper variant handling
        for (const item of order.items) {
          if (item.variantId && item.variant) {
            // Restore variant inventory
            const newVariantQty = item.variant.inventoryQty + item.quantity;
            
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { inventoryQty: newVariantQty },
            });

            // Create inventory log for variant
            await tx.inventoryLog.create({
              data: {
                storeId: order.storeId,
                productId: item.productId!,
                variantId: item.variantId,
                orderId,
                previousQty: item.variant.inventoryQty,
                newQty: newVariantQty,
                changeQty: item.quantity,
                reason: 'return_processed',
                note: `Refund: ${reason || 'Full refund'}`,
              },
            });
          } else if (item.product) {
            // Restore product inventory
            const newProductQty = item.product.inventoryQty + item.quantity;
            const lowStockThreshold = item.product.lowStockThreshold || 0;

            // Determine inventory status
            let inventoryStatus: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
            if (newProductQty === 0) {
              inventoryStatus = "OUT_OF_STOCK";
            } else if (newProductQty <= lowStockThreshold) {
              inventoryStatus = "LOW_STOCK";
            } else {
              inventoryStatus = "IN_STOCK";
            }

            await tx.product.update({
              where: { id: item.product.id },
              data: { 
                inventoryQty: newProductQty,
                inventoryStatus,
              },
            });

            // Create inventory log for product
            await tx.inventoryLog.create({
              data: {
                storeId: order.storeId,
                productId: item.product.id,
                orderId,
                previousQty: item.product.inventoryQty,
                newQty: newProductQty,
                changeQty: item.quantity,
                reason: 'return_processed',
                note: `Refund: ${reason || 'Full refund'}`,
              },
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
    // Runtime validation - fail if Stripe is not configured
    if (!stripe) {
      throw new Error("Stripe not initialized - STRIPE_SECRET_KEY is missing or invalid");
    }

    const options = stripeAccountId 
      ? { stripeAccount: stripeAccountId } 
      : undefined;
    
    return stripe.paymentIntents.retrieve(paymentIntentId, options);
  }
}

// Singleton instance
export const paymentService = new PaymentService();
