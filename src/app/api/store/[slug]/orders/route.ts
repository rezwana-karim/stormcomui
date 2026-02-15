// src/app/api/store/[slug]/orders/route.ts
// Store-specific order creation API (guest checkout)

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PaymentOrchestrator } from '@/lib/payments/payment-orchestrator';
import { z } from 'zod';
import { createId } from '@paralleldrive/cuid2';
import { InventoryStatus, OrderStatus, PaymentStatus, PaymentMethod } from '@prisma/client';
import { sendOrderConfirmationEmail } from '@/lib/email-service';
import { randomBytes } from 'crypto';
import { withRateLimit } from '@/middleware/rate-limit';
import { webhookService, WEBHOOK_EVENTS } from '@/lib/services/webhook.service';
import { discountService } from '@/lib/services/discount.service';

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const addressSchema = z.object({
  address: z.string().min(1, 'Address is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().optional(),
  postalCode: z.string().min(1, 'Postal code is required'),
  country: z.string().min(1, 'Country is required'),
});

const customerSchema = z.object({
  email: z.string().email('Invalid email address'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  // Phone validation: at least 10 digits, allows +, spaces, dashes, parentheses
  phone: z.string().regex(/^\+?[\d\s\-()]{10,}$/, 'Please enter a valid phone number'),
});

const orderItemSchema = z.object({
  productId: z.string().cuid('Invalid product ID'),
  variantId: z.string().cuid('Invalid variant ID').optional(),
  quantity: z.number().int().positive('Quantity must be positive'),
  price: z.number().min(0, 'Price must be non-negative'),
});

const createOrderSchema = z.object({
  customer: customerSchema,
  shippingAddress: addressSchema,
  billingAddress: addressSchema,
  items: z.array(orderItemSchema).min(1, 'At least one item is required'),
  subtotal: z.number().min(0, 'Subtotal must be non-negative'),
  taxAmount: z.number().min(0, 'Tax amount must be non-negative'),
  shippingAmount: z.number().min(0, 'Shipping amount must be non-negative'),
  totalAmount: z.number().min(0, 'Total amount must be non-negative'),
  // Payment method selection
  paymentMethod: z.enum(['CASH_ON_DELIVERY', 'CREDIT_CARD', 'DEBIT_CARD', 'MOBILE_BANKING', 'BANK_TRANSFER']).optional(),
  // Discount code (optional)
  discountCode: z.string().optional(),
  discountAmount: z.number().min(0).optional().default(0),
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Generate unique order number with format: ORD-YYYYMMDD-XXXX
 */
function generateOrderNumber(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  // Use crypto.randomBytes for cryptographically secure random numbers
  const random = randomBytes(2).readUInt16BE(0) % 10000;
  const randomStr = random.toString().padStart(4, '0');

  return `ORD-${year}${month}${day}-${randomStr}`;
}

/**
 * Format currency for display
 */
function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

// ============================================================================
// API ROUTE HANDLER
// ============================================================================

/**
 * POST /api/store/[slug]/orders
 * Create a new order (guest checkout)
 * 
 * Rate limited to prevent checkout abuse:
 * - Anonymous: 10 requests per minute
 * - Authenticated: Uses role-based limits
 * - Idempotency-Key header supported to prevent duplicate orders
 */
async function createOrderHandler(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // --- Idempotency Key Handling ---
    const idempotencyKey = request.headers.get('idempotency-key');
    if (idempotencyKey) {
      const existing = await prisma.idempotencyKey.findUnique({
        where: { key: idempotencyKey },
        include: { order: true },
      });
      if (existing && existing.order) {
        return NextResponse.json({
          success: true,
          order: {
            id: existing.order.id,
            orderNumber: existing.order.orderNumber,
            status: existing.order.status,
            totalAmount: existing.order.totalAmount,
          },
          idempotent: true,
        }, { status: 201 });
      }
    }

    // Parse and validate request body
    const body = await request.json();
    const validatedData = createOrderSchema.parse(body);

    // Step 1: Validate store exists and is active
    const store = await prisma.store.findUnique({
      where: { slug, deletedAt: null },
      select: {
        id: true,
        name: true,
        email: true,
        currency: true,
        subscriptionStatus: true,
        organizationId: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    // Check if store is active
    if (store.subscriptionStatus !== 'ACTIVE' && store.subscriptionStatus !== 'TRIAL') {
      return NextResponse.json(
        { error: 'Store is not currently accepting orders' },
        { status: 403 }
      );
    }

    // Step 2: Validate all cart items exist and fetch product details
    const productIds = validatedData.items.map((item) => item.productId);
    const variantIds = validatedData.items
      .filter((item) => item.variantId)
      .map((item) => item.variantId!);

    const [products, variants] = await Promise.all([
      prisma.product.findMany({
        where: {
          id: { in: productIds },
          storeId: store.id,
          status: 'ACTIVE',
          deletedAt: null,
        },
        select: {
          id: true,
          name: true,
          slug: true,
          sku: true,
          price: true,
          inventoryQty: true,
          trackInventory: true,
          thumbnailUrl: true,
        },
      }),
      variantIds.length > 0
        ? prisma.productVariant.findMany({
            where: {
              id: { in: variantIds },
              // SECURITY: Filter variants by storeId to enforce multi-tenant isolation
              product: {
                storeId: store.id,
              },
            },
            select: {
              id: true,
              productId: true,
              name: true,
              sku: true,
              price: true,
              inventoryQty: true,
            },
          })
        : Promise.resolve([]),
    ]);

    // Create lookup maps
    const productMap = new Map(products.map((p) => [p.id, p]));
    const variantMap = new Map(variants.map((v) => [v.id, v]));

    // Step 3: Validate inventory and pricing
    const inventoryErrors: string[] = [];

    // Build a sanitized list of items using server-side pricing to avoid client price drift
    const sanitizedItems: Array<z.infer<typeof orderItemSchema>> = [];

    for (const item of validatedData.items) {
      const product = productMap.get(item.productId);

      if (!product) {
        inventoryErrors.push(`Product ${item.productId} not found or not available`);
        continue;
      }

      if (item.variantId) {
        const variant = variantMap.get(item.variantId);
        if (!variant) {
          inventoryErrors.push(`Variant ${item.variantId} not found`);
          continue;
        }

        // Check variant inventory
        if (variant.inventoryQty < item.quantity) {
          inventoryErrors.push(
            `Insufficient stock for "${product.name} - ${variant.name}". Available: ${variant.inventoryQty}, Requested: ${item.quantity}`
          );
        }

        // Always trust server price to avoid price mismatch failures
        const expectedPrice = variant.price ?? product.price;
        sanitizedItems.push({ ...item, price: expectedPrice });
      } else {
        // Check product inventory
        if (product.trackInventory && product.inventoryQty < item.quantity) {
          inventoryErrors.push(
            `Insufficient stock for "${product.name}". Available: ${product.inventoryQty}, Requested: ${item.quantity}`
          );
        }

        // Always trust server price to avoid price mismatch failures
        sanitizedItems.push({ ...item, price: product.price });
      }
    }

    if (inventoryErrors.length > 0) {
      return NextResponse.json(
        {
          error: 'Inventory validation failed',
          details: inventoryErrors,
        },
        { status: 400 }
      );
    }

    // Step 4: Validate and apply discount code (if provided)
    let discountAmount = 0;
    if (validatedData.discountCode) {
      const discountResult = await discountService.applyCode(
        store.id,
        validatedData.discountCode,
        // Use server-trusted subtotal to avoid price drift issues
        sanitizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
        validatedData.shippingAmount,
        validatedData.customer.email
      );

      if (!discountResult.valid) {
        return NextResponse.json(
          {
            error: 'Invalid discount code',
            details: discountResult.error || 'The discount code is not valid',
          },
          { status: 400 }
        );
      }

      // Use the server-calculated discount amount
      discountAmount = discountResult.discountAmount;
    }

    // Step 5: Validate order totals
    const calculatedSubtotal = sanitizedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const calculatedTotal =
      calculatedSubtotal + validatedData.taxAmount + validatedData.shippingAmount - discountAmount;

    // Do not reject on client subtotal/total drift; trust server-calculated values

    // SECURITY: Normalize customer email to lowercase for consistent comparison
    const normalizedCustomerEmail = validatedData.customer.email.trim().toLowerCase();

    // Step 6: Create or get customer
    let customer = await prisma.customer.findUnique({
      where: {
        storeId_email: {
          storeId: store.id,
          email: normalizedCustomerEmail,
        },
      },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          storeId: store.id,
          email: normalizedCustomerEmail,
          firstName: validatedData.customer.firstName,
          lastName: validatedData.customer.lastName,
          phone: validatedData.customer.phone,
        },
      });
    }

    // Step 7: Generate unique order number
    let orderNumber = '';
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 10) {
      orderNumber = generateOrderNumber();
      const existing = await prisma.order.findUnique({
        where: {
          storeId_orderNumber: {
            storeId: store.id,
            orderNumber,
          },
        },
      });
      if (!existing) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      return NextResponse.json(
        { error: 'Failed to generate unique order number. Please try again.' },
        { status: 500 }
      );
    }

    // Step 8: Create order with items in a transaction
    // Note: Using longer timeout (30s) to accommodate inventory deduction for multiple items
    const order = await prisma.$transaction(
      async (tx) => {
        // Create order
        const newOrder = await tx.order.create({
          data: {
            storeId: store.id,
            customerId: customer!.id,
            orderNumber: orderNumber!,
            status: OrderStatus.PENDING,
            paymentStatus: validatedData.paymentMethod === 'CASH_ON_DELIVERY' 
              ? PaymentStatus.PENDING 
              : PaymentStatus.PENDING,
            paymentMethod: validatedData.paymentMethod 
              ? (validatedData.paymentMethod as PaymentMethod) 
              : PaymentMethod.CASH_ON_DELIVERY, // Default to COD
            subtotal: calculatedSubtotal,
            taxAmount: validatedData.taxAmount,
            shippingAmount: validatedData.shippingAmount,
            // Use server-validated discount amount, not client-provided value
            discountAmount: discountAmount,
            // SECURITY: Normalize discount code to uppercase for consistent comparison
            discountCode: validatedData.discountCode?.trim().toUpperCase() ?? null,
            totalAmount: calculatedTotal,
            shippingAddress: JSON.stringify(validatedData.shippingAddress),
            billingAddress: JSON.stringify(validatedData.billingAddress),
            ipAddress:
              request.headers.get('x-forwarded-for') ||
              request.headers.get('x-real-ip') ||
              undefined,
            // Customer info for quick access (also linked via customerId)
            customerName: `${validatedData.customer.firstName} ${validatedData.customer.lastName}`,
            customerEmail: normalizedCustomerEmail,
            customerPhone: validatedData.customer.phone,
            // Shipping method - TODO: Implement Pathao integration
            // pathaoAreaId will be added to validation schema when Pathao is ready
            shippingMethod: null, // TODO: Set to 'PATHAO' when pathaoAreaId is providedoAreaId is provided
            items: {
              create: validatedData.items.map((item) => {
                const product = productMap.get(item.productId)!;
                const variant = item.variantId
                  ? variantMap.get(item.variantId)
                  : undefined;

                return {
                  productId: item.productId,
                  variantId: item.variantId || null,
                  productName: product.name,
                  variantName: variant?.name || null,
                  sku: variant?.sku || product.sku,
                  image: product.thumbnailUrl || null,
                  // Persist server-trusted price
                  price: sanitizedItems.find((i) => i.productId === item.productId && i.variantId === item.variantId)?.price ?? item.price,
                  quantity: item.quantity,
                  subtotal: (sanitizedItems.find((i) => i.productId === item.productId && i.variantId === item.variantId)?.price ?? item.price) * item.quantity,
                  taxAmount: 0, // Tax is calculated at order level
                  discountAmount: 0,
                  totalAmount: (sanitizedItems.find((i) => i.productId === item.productId && i.variantId === item.variantId)?.price ?? item.price) * item.quantity,
                };
              }),
            },
          },
          include: {
            items: true,
            customer: true,
          },
        });

        // Step 9: Deduct inventory inline (avoiding nested transaction from InventoryService)
        // This prevents transaction timeout by keeping all operations in the same transaction
        for (const item of validatedData.items) {
          const product = productMap.get(item.productId)!;

          if (item.variantId) {
            // Variant-level deduction
            const variant = await tx.productVariant.findUnique({
              where: { id: item.variantId },
              select: {
                inventoryQty: true,
                lowStockThreshold: true,
                name: true,
              },
            });

            if (variant) {
              const newQty = variant.inventoryQty - item.quantity;

              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { inventoryQty: newQty },
              });

              await tx.inventoryLog.create({
                data: {
                  storeId: store.id,
                  productId: item.productId,
                  variantId: item.variantId,
                  orderId: newOrder.id,
                  previousQty: variant.inventoryQty,
                  newQty,
                  changeQty: -item.quantity,
                  reason: 'order_created',
                  note: `Order ${newOrder.orderNumber}`,
                },
              });
            }
          } else {
            // Product-level deduction
            const currentProduct = await tx.product.findUnique({
              where: { id: item.productId },
              select: {
                inventoryQty: true,
                lowStockThreshold: true,
                inventoryStatus: true,
              },
            });

            if (currentProduct && product.trackInventory) {
              const newQty = currentProduct.inventoryQty - item.quantity;
              // Use InventoryStatus enum instead of hardcoded strings
              const newStatus =
                newQty === 0
                  ? InventoryStatus.OUT_OF_STOCK
                  : newQty <= currentProduct.lowStockThreshold
                    ? InventoryStatus.LOW_STOCK
                    : InventoryStatus.IN_STOCK;

              await tx.product.update({
                where: { id: item.productId },
                data: {
                  inventoryQty: newQty,
                  inventoryStatus: newStatus,
                },
              });

              await tx.inventoryLog.create({
                data: {
                  storeId: store.id,
                  productId: item.productId,
                  orderId: newOrder.id,
                  previousQty: currentProduct.inventoryQty,
                  newQty,
                  changeQty: -item.quantity,
                  reason: 'order_created',
                  note: `Order ${newOrder.orderNumber}`,
                },
              });
            }
          }
        }

        // Update customer stats
        await tx.customer.update({
          where: { id: customer!.id },
          data: {
            totalOrders: { increment: 1 },
            totalSpent: { increment: calculatedTotal },
            averageOrderValue:
              (customer!.totalSpent + calculatedTotal) /
              (customer!.totalOrders + 1),
            lastOrderAt: new Date(),
          },
        });

        return newOrder;
      },
      {
        timeout: 30000, // 30 second timeout for complex orders
        maxWait: 10000, // 10 second max wait for transaction to start
      }
    );

    // Step 9: Store idempotency key (if provided)
    if (idempotencyKey) {
      // Idempotency keys expire after 24 hours
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await prisma.idempotencyKey.create({
        data: {
          id: createId(),
          key: idempotencyKey,
          orderId: order.id,
          expiresAt,
        },
      }).catch((error: unknown) => {
        // Idempotency key creation failure should not fail the order
        // as the order was already successfully created
        console.error('Failed to create idempotency key:', error);
      });
    }

    // Step 10: Increment discount code usage (if used)
    if (validatedData.discountCode) {
      discountService.incrementUsage(store.id, validatedData.discountCode).catch((error) => {
        console.error('Failed to increment discount code usage:', error);
      });
    }

    // Step 10: If paying by card, initiate SSLCommerz session
    let paymentUrl: string | undefined;
    let paymentError: string | undefined;

    if (validatedData.paymentMethod === 'CREDIT_CARD') {
      try {
        const paymentResult = await PaymentOrchestrator.createPayment({
          orderId: order.id,
          amount: calculatedTotal,
          currency: store.currency ?? 'BDT',
          gateway: 'SSLCOMMERZ',
          method: 'CREDIT_CARD',
          customerEmail: normalizedCustomerEmail,
          customerName: `${validatedData.customer.firstName} ${validatedData.customer.lastName}`.trim(),
          customerPhone: validatedData.customer.phone,
          organizationId: store.organizationId,
          storeId: store.id,
          metadata: {
            orderNumber,
            itemCount: validatedData.items.length,
            shippingAddress: validatedData.shippingAddress,
            billingAddress: validatedData.billingAddress,
          },
        });

        if (paymentResult.success && 'gatewayPageURL' in paymentResult && paymentResult.gatewayPageURL) {
          paymentUrl = String(paymentResult.gatewayPageURL);
        } else {
          paymentError = paymentResult.error?.message || 'Payment initialization failed';
        }
      } catch (err) {
        console.error('SSLCommerz payment initiation failed:', err);
        paymentError = err instanceof Error ? err.message : 'Payment initialization failed';
      }
    }

    // Step 11: Send order confirmation email (non-blocking)
    sendOrderConfirmationEmail(validatedData.customer.email, {
      customerName: `${validatedData.customer.firstName} ${validatedData.customer.lastName}`,
      orderNumber: orderNumber!,
      orderTotal: formatCurrency(calculatedTotal, store.currency),
      orderItems: validatedData.items.map((item) => {
        const product = productMap.get(item.productId)!;
        const variant = item.variantId ? variantMap.get(item.variantId) : undefined;
        const itemName = variant ? `${product.name} - ${variant.name}` : product.name;

        return {
          name: itemName,
          quantity: item.quantity,
          price: formatCurrency(item.price * item.quantity, store.currency),
        };
      }),
      shippingAddress: validatedData.shippingAddress,
      storeName: store.name,
    }).catch((error) => {
      console.error('Failed to send order confirmation email:', error);
      // Don't fail the order creation if email fails
    });

    // Step 12: Dispatch webhook event (non-blocking)
    webhookService.dispatch(store.id, WEBHOOK_EVENTS.ORDER_CREATED, {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      customer: {
        email: normalizedCustomerEmail,
        firstName: validatedData.customer.firstName,
        lastName: validatedData.customer.lastName,
        phone: validatedData.customer.phone,
      },
      amounts: {
        subtotal: order.subtotal,
        tax: order.taxAmount,
        shipping: order.shippingAmount,
        discount: order.discountAmount,
        total: order.totalAmount,
      },
      itemCount: order.items.length,
      createdAt: order.createdAt.toISOString(),
    }).catch((error) => {
      console.error('Failed to dispatch webhook:', error);
    });

    // Step 13: Return success response
    return NextResponse.json(
      {
        success: true,
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          totalAmount: order.totalAmount,
        },
        ...(paymentUrl ? { paymentUrl } : {}),
        ...(paymentError ? { paymentError } : {}),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/store/[slug]/orders error:', error);

    // Handle validation errors
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: 'Validation error',
          details: error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    // Handle database errors
    if (error instanceof Error) {
      // Check for inventory errors (thrown by InventoryService)
      if (error.message.includes('Insufficient stock')) {
        return NextResponse.json(
          {
            error: 'Inventory error',
            details: error.message,
          },
          { status: 400 }
        );
      }

      // Check for unique constraint violations
      if (error.message.includes('Unique constraint')) {
        return NextResponse.json(
          {
            error: 'Order number conflict. Please try again.',
          },
          { status: 409 }
        );
      }
    }

    // Generic error response
    return NextResponse.json(
      {
        error: 'Failed to create order',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// Export with rate limiting middleware
// Stricter limits for checkout to prevent abuse (10 orders per minute for anonymous)
export const POST = withRateLimit(createOrderHandler, {
  // Custom rate limit for checkout: 10 requests per minute for anonymous users
  // Authenticated users will use their role-based limits
  maxRequests: 10,
  windowMs: 60000,
});
