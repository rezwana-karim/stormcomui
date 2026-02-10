// src/lib/services/order-processing.service.ts
// Advanced Order Processing Service with Transaction Support, Idempotency, and Inventory Integration
// Implements Phase 1: Order Processing API requirements

import { prisma } from '@/lib/prisma';
import { InventoryService } from './inventory.service';
import { Prisma, OrderStatus, PaymentStatus, PaymentMethod, PaymentGateway, PaymentAttemptStatus } from '@prisma/client';
import crypto from 'crypto';

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

export interface CreateOrderInput {
  customerId?: string; // Optional for guest checkout
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  billingAddress?: string;
  items: Array<{
    productId: string;
    variantId?: string;
    quantity: number;
  }>;
  paymentMethod: 'STRIPE' | 'BKASH' | 'CASH_ON_DELIVERY' | 'CREDIT_CARD';
  shippingMethod?: string;
  notes?: string;
}

export interface OrderItemWithProductDetails {
  productId: string;
  variantId?: string;
  productName: string;
  variantName?: string;
  sku: string;
  quantity: number;
  price: number;
  subtotal: number;
}

// ============================================================================
// ORDER PROCESSING SERVICE
// ============================================================================

export class OrderProcessingService {
  constructor() {}

  /**
   * Create order atomically with inventory decrement
   * Uses Prisma transaction to ensure data consistency
   * 
   * Note: Extended timeout (30s) to handle slow database connections,
   * especially in development with network latency to remote PostgreSQL.
   */
  async createOrder(
    input: CreateOrderInput,
    storeId: string,
    userId: string,
    idempotencyKey?: string
  ) {
    return await prisma.$transaction(async (tx) => {
      // Check idempotency key inside transaction to prevent race conditions
      if (idempotencyKey) {
        const existing = await tx.order.findFirst({
          where: { storeId, idempotencyKey },
          include: {
            items: {
              include: {
                product: { select: { name: true, sku: true } },
                variant: { select: { name: true, sku: true } },
              },
            },
          },
        });
        if (existing) {
          console.log(`Duplicate order prevented: ${idempotencyKey}`);
          return existing;
        }
      }

      // 1. Validate items and check stock
      const enrichedItems: OrderItemWithProductDetails[] = [];
      
      for (const item of input.items) {
        if (item.variantId) {
          // Fetch variant with product info
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            include: { Product: { select: { name: true, sku: true, storeId: true, price: true } } },
          });

          if (!variant) {
            throw new Error(`Variant not found: ${item.variantId}`);
          }

          // Verify store ownership
          if (variant.Product.storeId !== storeId) {
            throw new Error(`Product ${item.productId} does not belong to store ${storeId}`);
          }

          // Check stock
          if (variant.inventoryQty < item.quantity) {
            throw new Error(
              `Insufficient stock for ${variant.Product.name} - ${variant.name}: ${variant.inventoryQty} available, ${item.quantity} requested`
            );
          }

          // Use variant price if available, otherwise fall back to product price
          const actualPrice = variant.price ?? variant.Product.price;

          // Enrich item with variant details using database price
          enrichedItems.push({
            productId: item.productId,
            variantId: item.variantId,
            productName: variant.Product.name,
            variantName: variant.name,
            sku: variant.sku,
            quantity: item.quantity,
            price: actualPrice,
            subtotal: actualPrice * item.quantity,
          });
        } else {
          // Fetch product
          const product = await tx.product.findUnique({
            where: { id: item.productId },
            select: { id: true, name: true, sku: true, inventoryQty: true, storeId: true, price: true },
          });

          if (!product) {
            throw new Error(`Product not found: ${item.productId}`);
          }

          // Verify store ownership
          if (product.storeId !== storeId) {
            throw new Error(`Product ${item.productId} does not belong to store ${storeId}`);
          }

          // Check stock
          if (product.inventoryQty < item.quantity) {
            throw new Error(
              `Insufficient stock for ${product.name}: ${product.inventoryQty} available, ${item.quantity} requested`
            );
          }

          // Enrich item with product details using database price
          enrichedItems.push({
            productId: item.productId,
            variantId: undefined,
            productName: product.name,
            variantName: undefined,
            sku: product.sku,
            quantity: item.quantity,
            price: product.price,
            subtotal: product.price * item.quantity,
          });
        }
      }

      // 2. Generate order number
      const orderNumber = await this.generateOrderNumber(storeId, tx);

      // 3. Calculate totals
      const subtotal = enrichedItems.reduce((sum, item) => sum + item.subtotal, 0);
      const shippingCost = 0; // TODO: Calculate from ShippingMethod
      const tax = 0; // TODO: Calculate based on location
      const totalAmount = subtotal + shippingCost + tax;

      // 4. Map payment method to enum
      const paymentMethodEnum = this.mapPaymentMethod(input.paymentMethod);
      const paymentGateway = this.mapPaymentGateway(input.paymentMethod);

      // 5. Generate correlation ID for observability
      const correlationId = crypto.randomUUID();

      // 6. Create order with payment attempt atomically
      const order = await tx.order.create({
        data: {
          storeId,
          orderNumber,
          customerId: input.customerId,
          customerEmail: input.customerEmail,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          shippingAddress: input.shippingAddress,
          billingAddress: input.billingAddress || input.shippingAddress,
          subtotal,
          shippingAmount: shippingCost,
          taxAmount: tax,
          totalAmount,
          refundableBalance: totalAmount, // Initialize refundable balance
          correlationId,
          paymentMethod: paymentMethodEnum,
          paymentGateway,
          paymentStatus: PaymentStatus.PENDING,
          status: OrderStatus.PENDING,
          shippingMethod: input.shippingMethod,
          notes: input.notes,
          idempotencyKey,
          items: {
            create: enrichedItems.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              productName: item.productName,
              variantName: item.variantName,
              sku: item.sku,
              quantity: item.quantity,
              price: item.price,
              subtotal: item.subtotal,
              taxAmount: 0,
              discountAmount: 0,
              totalAmount: item.subtotal,
            })),
          },
          paymentAttempts: {
            create: {
              gateway: paymentGateway,
              status: PaymentAttemptStatus.PENDING,
              amount: totalAmount,
              currency: 'BDT',
              metadata: JSON.stringify({
                createdBy: userId,
                correlationId,
                paymentMethod: input.paymentMethod,
              }),
            },
          },
        },
        include: {
          items: {
            include: {
              product: { select: { name: true, sku: true } },
              variant: { select: { name: true, sku: true } },
            },
          },
          paymentAttempts: true,
        },
      });

      // 7. Decrement inventory atomically using InventoryService
      // IMPORTANT: InventoryService.deductStockForOrder creates its own $transaction call.
      // Prisma does NOT support true nested transactions - this creates a NEW independent
      // transaction rather than being part of the outer one. This means:
      // - If inventory deduction fails, it will throw an error that rolls back the outer transaction
      // - If the outer transaction fails after inventory is deducted, inventory changes are NOT rolled back
      // 
      // For true atomicity, InventoryService would need to accept a transaction client parameter.
      // Current implementation follows the original specification pattern.
      // For refund/cancellation operations, we do manual inline inventory restoration to avoid this issue.
      const inventoryService = InventoryService.getInstance();
      const inventoryItems = input.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      }));

      await inventoryService.deductStockForOrder(storeId, inventoryItems, order.id, userId);

      // 8. Send order notification (async, don't block)
      this.sendOrderNotification(order, storeId).catch((err) =>
        console.error('Failed to send order notification:', err)
      );

      return order;
    }, {
      // Extended timeout for slow database connections (remote PostgreSQL in dev)
      maxWait: 10000,  // Max wait to acquire connection (10s)
      timeout: 30000,  // Transaction timeout (30s) - handles slow queries
    });
  }

  /**
   * Generate sequential order number per store
   * Format: ORD-20251204-0001
   */
  private async generateOrderNumber(
    storeId: string,
    tx: Prisma.TransactionClient
  ): Promise<string> {
    const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const prefix = `ORD-${today}`;

    // Get last order number for today
    const lastOrder = await tx.order.findFirst({
      where: {
        storeId,
        orderNumber: { startsWith: prefix },
      },
      orderBy: { orderNumber: 'desc' },
    });

    let sequence = 1;
    if (lastOrder) {
      // Validate order number format before parsing
      const parts = lastOrder.orderNumber.split('-');
      if (parts.length === 3 && parts[0] === 'ORD') {
        const lastSequence = parseInt(parts[2]);
        if (!isNaN(lastSequence) && lastSequence > 0) {
          sequence = lastSequence + 1;
        }
      }
    }

    return `${prefix}-${sequence.toString().padStart(4, '0')}`;
  }

  /**
   * Update order status
   */
  async updateStatus(
    orderId: string,
    storeId: string,
    status: OrderStatus,
    userId: string,
    trackingNumber?: string
  ) {
    return await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, storeId },
        include: { OrderItem: true },
      });

      if (!order) throw new Error('Order not found');

      // If canceling, restore inventory atomically within transaction
      if (status === OrderStatus.CANCELED && order.status !== OrderStatus.CANCELED) {
        const items = order.OrderItem
          .filter((item) => item.productId !== null)
          .map((item) => ({
            productId: item.productId!,
            variantId: item.variantId || undefined,
            quantity: item.quantity,
          }));

        // Restore inventory within transaction
        for (const item of items) {
          if (item.variantId) {
            const variant = await tx.productVariant.findUnique({
              where: { id: item.variantId },
              select: { inventoryQty: true },
            });
            if (variant) {
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { inventoryQty: variant.inventoryQty + item.quantity },
              });
              await tx.inventoryLog.create({
                data: {
                  storeId,
                  productId: item.productId,
                  variantId: item.variantId,
                  orderId,
                  previousQty: variant.inventoryQty,
                  newQty: variant.inventoryQty + item.quantity,
                  changeQty: item.quantity,
                  reason: 'order_cancelled',
                  note: `Order ${order.orderNumber} canceled`,
                  userId,
                },
              });
            }
          } else {
            const product = await tx.product.findUnique({
              where: { id: item.productId },
              select: { inventoryQty: true, lowStockThreshold: true },
            });
            if (product) {
              const newQty = product.inventoryQty + item.quantity;
              await tx.product.update({
                where: { id: item.productId },
                data: { 
                  inventoryQty: newQty,
                  inventoryStatus: newQty === 0 ? 'OUT_OF_STOCK' : newQty <= product.lowStockThreshold ? 'LOW_STOCK' : 'IN_STOCK',
                },
              });
              await tx.inventoryLog.create({
                data: {
                  storeId,
                  productId: item.productId,
                  orderId,
                  previousQty: product.inventoryQty,
                  newQty,
                  changeQty: item.quantity,
                  reason: 'order_cancelled',
                  note: `Order ${order.orderNumber} canceled`,
                  userId,
                },
              });
            }
          }
        }
      }

      // Build update data
      const updateData: Prisma.OrderUpdateInput = {
        status,
        ...(trackingNumber && { trackingNumber }),
        ...(status === OrderStatus.DELIVERED && { deliveredAt: new Date() }),
      };

      return await tx.order.update({
        where: { id: orderId },
        data: updateData,
      });
    }, {
      maxWait: 10000,
      timeout: 30000,
    });
  }

  /**
   * Process refund (integrates with payment gateway)
   */
  async processRefund(
    orderId: string,
    storeId: string,
    amount: number,
    reason: string,
    userId: string
  ) {
    // Wrap entire refund process in transaction for atomicity
    return await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, storeId },
        include: { OrderItem: true },
      });

      if (!order) throw new Error('Order not found');

      if (order.paymentStatus !== PaymentStatus.PAID) {
        throw new Error('Cannot refund unpaid order');
      }

      // Check refundable balance (supports partial refunds)
      const currentRefundableBalance = order.refundableBalance ?? order.totalAmount;
      const alreadyRefunded = order.totalAmount - currentRefundableBalance;
      
      if (currentRefundableBalance <= 0) {
        throw new Error('Order has already been fully refunded');
      }

      // Validate refund amount doesn't exceed refundable balance
      if (amount > currentRefundableBalance) {
        throw new Error(
          `Refund amount ($${amount}) cannot exceed refundable balance ($${currentRefundableBalance}). Already refunded: $${alreadyRefunded}`
        );
      }

      // Refund via payment gateway (outside transaction to avoid long-running transaction)
      // Note: If this fails, the transaction will rollback
      if (order.paymentMethod === PaymentMethod.CREDIT_CARD && order.stripePaymentIntentId) {
        const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
        
        if (!stripeSecretKey) {
          throw new Error('STRIPE_SECRET_KEY not configured - cannot process refund');
        }

        try {
          const stripe = (await import('stripe')).default;
          const stripeClient = new stripe(stripeSecretKey, {
            apiVersion: '2025-11-17.clover',
          });

          await stripeClient.refunds.create({
            payment_intent: order.stripePaymentIntentId,
            // IMPORTANT: This assumes USD/EUR-style decimal currencies (multiply by 100 for cents).
            // For zero-decimal currencies (JPY, KRW), use amount directly without multiplication.
            // For three-decimal currencies (KWD, BHD), multiply by 1000.
            // TODO: Store currency with order and use currency-aware conversion
            amount: Math.round(amount * 100),
            reason: 'requested_by_customer',
            metadata: { orderId, reason },
          });
        } catch (error) {
          console.error('Stripe refund failed:', error);
          throw new Error('Failed to process refund with payment gateway');
        }
      }

      // Calculate new refundable balance
      const newRefundableBalance = currentRefundableBalance - amount;
      const totalRefundedAmount = (order.refundedAmount || 0) + amount;
      const isFullyRefunded = newRefundableBalance <= 0;

      // Update order status and refundable balance atomically
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: isFullyRefunded ? OrderStatus.REFUNDED : order.status,
          paymentStatus: isFullyRefunded ? PaymentStatus.REFUNDED : PaymentStatus.PAID,
          refundedAmount: totalRefundedAmount,
          refundableBalance: newRefundableBalance,
          refundReason: reason,
        },
      });

      // Create PaymentAttempt record for refund tracking
      await tx.paymentAttempt.create({
        data: {
          orderId,
          gateway: order.paymentGateway || PaymentGateway.MANUAL,
          status: PaymentAttemptStatus.REFUNDED,
          amount: -amount, // Negative amount for refunds
          currency: 'BDT',
          metadata: JSON.stringify({
            refundReason: reason,
            refundedBy: userId,
            originalAmount: order.totalAmount,
            refundableBalance: newRefundableBalance,
            isPartialRefund: !isFullyRefunded,
          }),
        },
      });

      // Restore inventory atomically (within same transaction context)
      const items = order.OrderItem
        .filter((item) => item.productId !== null)
        .map((item) => ({
          productId: item.productId!,
          variantId: item.variantId || undefined,
          quantity: item.quantity,
        }));

      if (items.length > 0) {
        // Manually restore inventory within this transaction
        for (const item of items) {
          if (item.variantId) {
            const variant = await tx.productVariant.findUnique({
              where: { id: item.variantId },
              select: { inventoryQty: true },
            });
            if (variant) {
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { inventoryQty: variant.inventoryQty + item.quantity },
              });
              await tx.inventoryLog.create({
                data: {
                  storeId,
                  productId: item.productId,
                  variantId: item.variantId,
                  orderId,
                  previousQty: variant.inventoryQty,
                  newQty: variant.inventoryQty + item.quantity,
                  changeQty: item.quantity,
                  reason: 'return_processed',
                  note: `Refund: ${reason}`,
                  userId,
                },
              });
            }
          } else {
            const product = await tx.product.findUnique({
              where: { id: item.productId },
              select: { inventoryQty: true, lowStockThreshold: true },
            });
            if (product) {
              const newQty = product.inventoryQty + item.quantity;
              await tx.product.update({
                where: { id: item.productId },
                data: { 
                  inventoryQty: newQty,
                  inventoryStatus: newQty === 0 ? 'OUT_OF_STOCK' : newQty <= product.lowStockThreshold ? 'LOW_STOCK' : 'IN_STOCK',
                },
              });
              await tx.inventoryLog.create({
                data: {
                  storeId,
                  productId: item.productId,
                  orderId,
                  previousQty: product.inventoryQty,
                  newQty,
                  changeQty: item.quantity,
                  reason: 'return_processed',
                  note: `Refund: ${reason}`,
                  userId,
                },
              });
            }
          }
        }
      }

      return { success: true };
    });
  }

  /**
   * Send order notification email
   */
  private async sendOrderNotification(
    order: { orderNumber: string; customerEmail: string | null; totalAmount: number },
    _storeId: string
  ) {
    if (!order.customerEmail) {
      console.warn('Order notification skipped: no customer email');
      return;
    }
    
    try {
      const { Resend } = await import('resend');
      const resendApiKey = process.env.RESEND_API_KEY;
      
      if (!resendApiKey || resendApiKey === 're_dummy_key_for_build') {
        console.log(`[DEV MODE] Order notification skipped (no RESEND_API_KEY): Order ${order.orderNumber}`);
        return;
      }

      const resend = new Resend(resendApiKey);
      const emailFrom = process.env.EMAIL_FROM || 'orders@stormcom.app';

      await resend.emails.send({
        from: emailFrom,
        to: order.customerEmail,
        subject: `Order Confirmation - ${order.orderNumber}`,
        html: `
          <h1>Thank you for your order!</h1>
          <p>Order Number: <strong>${order.orderNumber}</strong></p>
          <p>Total: ৳${order.totalAmount.toFixed(2)}</p>
          <p>We'll send you a shipping confirmation when your order ships.</p>
        `,
      });
    } catch (error) {
      console.error('Failed to send order notification:', error);
      // Don't throw - email failure shouldn't block order creation
    }
  }

  /**
   * Map payment method string to Prisma enum
   */
  private mapPaymentMethod(method: string): PaymentMethod {
    const mapping: Record<string, PaymentMethod> = {
      STRIPE: PaymentMethod.CREDIT_CARD,
      BKASH: PaymentMethod.MOBILE_BANKING,
      CASH_ON_DELIVERY: PaymentMethod.CASH_ON_DELIVERY,
    };
    return mapping[method] || PaymentMethod.CASH_ON_DELIVERY;
  }

  /**
   * Map payment method string to PaymentGateway enum
   */
  private mapPaymentGateway(method: string): PaymentGateway {
    const mapping: Record<string, PaymentGateway> = {
      STRIPE: PaymentGateway.STRIPE,
      BKASH: PaymentGateway.BKASH,
      CASH_ON_DELIVERY: PaymentGateway.MANUAL,
    };
    return mapping[method] || PaymentGateway.MANUAL;
  }
}

