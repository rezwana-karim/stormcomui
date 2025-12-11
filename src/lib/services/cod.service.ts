/**
 * COD (Cash on Delivery) Service
 * 
 * Handles COD-specific order processing, phone verification, fraud prevention,
 * and collection tracking for Bangladesh market.
 */

import { prisma } from '@/lib/prisma';
import { sendCODConfirmationEmail } from '@/lib/email-service';
import { OrderStatus, PaymentStatus, PaymentMethod } from '@prisma/client';

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

export interface CreateCODOrderInput {
  storeId: string;
  userId?: string; // Optional for guest checkout
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: {
    address: string;
    city: string;
    state?: string;
    postalCode: string;
    country: string;
  };
  billingAddress?: string;
  items: Array<{
    productId: string;
    variantId?: string;
    quantity: number;
  }>;
  subtotal: number;
  taxAmount: number;
  shippingAmount: number;
  discountAmount: number;
  codFee: number;
  notes?: string;
  locale?: 'en' | 'bn';
  idempotencyKey?: string;
}

export interface CODCollectionUpdate {
  orderId: string;
  status: 'COLLECTED' | 'FAILED';
  collectedAmount?: number;
  failureReason?: string;
  notes?: string;
}

// ============================================================================
// COD SERVICE
// ============================================================================

export class CODService {
  /**
   * Validate Bangladesh phone number format
   */
  static validateBangladeshPhone(phone: string): boolean {
    const bdPhoneRegex = /^(\+880|880|0)?1[3-9]\d{8}$/;
    return bdPhoneRegex.test(phone.replace(/\s+/g, ''));
  }

  /**
   * Calculate COD fee based on order subtotal
   * BDT 50 for orders < 500, free for >= 500
   */
  static calculateCODFee(subtotal: number): number {
    return subtotal < 500 ? 50 : 0;
  }

  /**
   * Check if customer is eligible for COD
   * Returns { eligible: boolean, reason?: string }
   */
  static async checkCODEligibility(
    customerEmail: string,
    totalAmount: number
  ): Promise<{ eligible: boolean; reason?: string }> {
    // Check for failed deliveries in the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const failedCODOrders = await prisma.order.count({
      where: {
        customerEmail,
        paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
        status: OrderStatus.CANCELED,
        codCollectionStatus: 'FAILED',
        createdAt: {
          gte: thirtyDaysAgo,
        },
      },
    });

    // Block if 2+ failed deliveries in last 30 days
    if (failedCODOrders >= 2) {
      return {
        eligible: false,
        reason: 'COD not available due to previous failed deliveries',
      };
    }

    // Check if first-time customer
    const previousOrders = await prisma.order.count({
      where: { customerEmail },
    });

    const isFirstTime = previousOrders === 0;

    // First-time customer limit: BDT 10,000
    if (isFirstTime && totalAmount > 10000) {
      return {
        eligible: false,
        reason: 'COD limit exceeded for first-time customers (max BDT 10,000)',
      };
    }

    return { eligible: true };
  }

  /**
   * Create COD order with phone verification and fraud checks
   */
  static async createCODOrder(input: CreateCODOrderInput) {
    // 1. Validate phone number
    if (!this.validateBangladeshPhone(input.customerPhone)) {
      throw new Error('Invalid Bangladesh phone number format');
    }

    // 2. Calculate total amount
    const totalAmount =
      input.subtotal +
      input.taxAmount +
      input.shippingAmount +
      input.codFee -
      input.discountAmount;

    // 3. Check COD eligibility
    const eligibility = await this.checkCODEligibility(
      input.customerEmail,
      totalAmount
    );

    if (!eligibility.eligible) {
      throw new Error(eligibility.reason || 'COD not available');
    }

    // 4. Create order in transaction
    const order = await prisma.$transaction(async (tx) => {
      // Check idempotency
      if (input.idempotencyKey) {
        const existing = await tx.order.findFirst({
          where: {
            storeId: input.storeId,
            idempotencyKey: input.idempotencyKey,
          },
          include: { items: true },
        });
        if (existing) {
          console.log(`Duplicate COD order prevented: ${input.idempotencyKey}`);
          return existing;
        }
      }

      // Validate items and fetch prices
      const enrichedItems = [];
      for (const item of input.items) {
        let product, variant, price, sku, productName, variantName;

        if (item.variantId) {
          variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            include: { product: true },
          });

          if (!variant) {
            throw new Error(`Variant not found: ${item.variantId}`);
          }

          if (variant.product.storeId !== input.storeId) {
            throw new Error(
              `Product ${item.productId} does not belong to store ${input.storeId}`
            );
          }

          // Check variant stock
          if (variant.inventoryQty < item.quantity) {
            throw new Error(
              `Insufficient stock for ${variant.product.name} - ${variant.name}`
            );
          }

          product = variant.product;
          price = variant.price || variant.product.price;
          sku = variant.sku || variant.product.sku;
          productName = variant.product.name;
          variantName = variant.name;
        } else {
          product = await tx.product.findUnique({
            where: { id: item.productId },
          });

          if (!product) {
            throw new Error(`Product not found: ${item.productId}`);
          }

          if (product.storeId !== input.storeId) {
            throw new Error(
              `Product ${item.productId} does not belong to store ${input.storeId}`
            );
          }

          // Check product stock
          if (product.inventoryQty < item.quantity) {
            throw new Error(`Insufficient stock for ${product.name}`);
          }

          price = product.price;
          sku = product.sku;
          productName = product.name;
          variantName = null;
        }

        enrichedItems.push({
          productId: item.productId,
          variantId: item.variantId,
          productName,
          variantName,
          sku,
          quantity: item.quantity,
          price,
          subtotal: price * item.quantity,
          taxAmount: 0,
          discountAmount: 0,
          totalAmount: price * item.quantity,
        });

        // Reserve inventory
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: {
              inventoryQty: { decrement: item.quantity },
            },
          });
        } else {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              inventoryQty: { decrement: item.quantity },
            },
          });
        }

        // Create inventory log
        await tx.inventoryLog.create({
          data: {
            storeId: input.storeId,
            productId: item.productId,
            variantId: item.variantId,
            previousQty: item.variantId
              ? variant!.inventoryQty
              : product!.inventoryQty,
            newQty: item.variantId
              ? variant!.inventoryQty - item.quantity
              : product!.inventoryQty - item.quantity,
            changeQty: -item.quantity,
            reason: 'ORDER_CREATED',
            note: 'COD order inventory reservation',
            userId: input.userId,
          },
        });
      }

      // Generate order number
      const today = new Date();
      const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
      const orderCount = await tx.order.count({
        where: {
          storeId: input.storeId,
          createdAt: {
            gte: new Date(today.setHours(0, 0, 0, 0)),
          },
        },
      });
      const orderNumber = `ORD-${dateStr}-${(orderCount + 1).toString().padStart(4, '0')}`;

      // Create order
      const newOrder = await tx.order.create({
        data: {
          storeId: input.storeId,
          customerId: input.userId,
          customerEmail: input.customerEmail,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          orderNumber,
          status: OrderStatus.PENDING,
          idempotencyKey: input.idempotencyKey,
          subtotal: input.subtotal,
          taxAmount: input.taxAmount,
          shippingAmount: input.shippingAmount,
          discountAmount: input.discountAmount,
          totalAmount,
          paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
          paymentStatus: PaymentStatus.PENDING,
          shippingAddress: JSON.stringify(input.shippingAddress),
          billingAddress: input.billingAddress,
          notes: input.notes,
          // COD-specific fields
          codFee: input.codFee,
          phoneVerified: true, // Marked as verified if phone format is valid
          deliveryAttempts: 0,
          codCollectionStatus: 'PENDING',
          estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days
          items: {
            create: enrichedItems,
          },
        },
        include: {
          items: {
            include: {
              product: { select: { name: true, sku: true } },
              variant: { select: { name: true, sku: true } },
            },
          },
          store: { select: { name: true } },
        },
      });

      return newOrder;
    });

    // 5. Send COD confirmation email
    try {
      // Get store name
      const store = await prisma.store.findUnique({
        where: { id: order.storeId },
        select: { name: true },
      });

      const shippingAddress = JSON.parse(order.shippingAddress || '{}');
      const estimatedDelivery = order.estimatedDelivery
        ? order.estimatedDelivery.toLocaleDateString(
            input.locale === 'bn' ? 'bn-BD' : 'en-US',
            {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            }
          )
        : 'Within 5-7 business days';

      await sendCODConfirmationEmail(order.customerEmail!, {
        customerName: order.customerName || 'Customer',
        orderNumber: order.orderNumber,
        orderTotal: `৳${totalAmount.toFixed(2)}`,
        codFee: `৳${input.codFee.toFixed(2)}`,
        orderItems: order.items.map((item) => ({
          name: item.productName + (item.variantName ? ` - ${item.variantName}` : ''),
          quantity: item.quantity,
          price: `৳${item.price.toFixed(2)}`,
        })),
        shippingAddress,
        estimatedDelivery,
        storeName: store?.name || 'StormCom',
        locale: input.locale,
      });
    } catch (emailError) {
      console.error('Failed to send COD confirmation email:', emailError);
      // Don't throw error - order is already created
    }

    return order;
  }

  /**
   * Update COD collection status
   */
  static async updateCollectionStatus(update: CODCollectionUpdate) {
    const order = await prisma.order.findUnique({
      where: { id: update.orderId },
      include: { items: true },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    if (order.paymentMethod !== PaymentMethod.CASH_ON_DELIVERY) {
      throw new Error('Order is not a COD order');
    }

    // Update order based on collection status
    if (update.status === 'COLLECTED') {
      await prisma.order.update({
        where: { id: update.orderId },
        data: {
          status: OrderStatus.DELIVERED,
          paymentStatus: PaymentStatus.PAID,
          codCollectionStatus: 'COLLECTED',
          codCollectedAt: new Date(),
          deliveredAt: new Date(),
          adminNote: update.notes,
        },
      });
    } else if (update.status === 'FAILED') {
      // Restore inventory on failed delivery
      await prisma.$transaction(async (tx) => {
        // Update order status
        await tx.order.update({
          where: { id: update.orderId },
          data: {
            status: OrderStatus.CANCELED,
            paymentStatus: PaymentStatus.FAILED,
            codCollectionStatus: 'FAILED',
            cancelReason: update.failureReason || 'Delivery failed - customer refused to pay',
            canceledAt: new Date(),
            adminNote: update.notes,
          },
        });

        // Restore inventory for each item
        for (const item of order.items) {
          if (item.variantId) {
            const variant = await tx.productVariant.findUnique({
              where: { id: item.variantId },
            });

            await tx.productVariant.update({
              where: { id: item.variantId },
              data: {
                inventoryQty: { increment: item.quantity },
              },
            });

            // Log inventory restoration
            await tx.inventoryLog.create({
              data: {
                storeId: order.storeId,
                productId: item.productId!,
                variantId: item.variantId,
                previousQty: variant!.inventoryQty,
                newQty: variant!.inventoryQty + item.quantity,
                changeQty: item.quantity,
                reason: 'ORDER_CANCELED',
                note: 'COD delivery failed - inventory restored',
                orderId: order.id,
              },
            });
          } else {
            const product = await tx.product.findUnique({
              where: { id: item.productId! },
            });

            await tx.product.update({
              where: { id: item.productId! },
              data: {
                inventoryQty: { increment: item.quantity },
              },
            });

            // Log inventory restoration
            await tx.inventoryLog.create({
              data: {
                storeId: order.storeId,
                productId: item.productId!,
                variantId: null,
                previousQty: product!.inventoryQty,
                newQty: product!.inventoryQty + item.quantity,
                changeQty: item.quantity,
                reason: 'ORDER_CANCELED',
                note: 'COD delivery failed - inventory restored',
                orderId: order.id,
              },
            });
          }
        }
      });
    }

    return await prisma.order.findUnique({
      where: { id: update.orderId },
      include: { items: true },
    });
  }

  /**
   * Increment delivery attempts
   */
  static async incrementDeliveryAttempt(orderId: string) {
    return await prisma.order.update({
      where: { id: orderId },
      data: {
        deliveryAttempts: { increment: 1 },
      },
    });
  }

  /**
   * Get COD orders pending collection for a store
   */
  static async getPendingCollections(storeId: string) {
    return await prisma.order.findMany({
      where: {
        storeId,
        paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
        codCollectionStatus: 'PENDING',
        status: {
          in: [OrderStatus.PENDING, OrderStatus.PROCESSING, OrderStatus.SHIPPED],
        },
      },
      include: {
        items: {
          include: {
            product: { select: { name: true } },
            variant: { select: { name: true } },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
