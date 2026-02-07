// src/app/api/orders/route.ts
// Orders API Routes - List and Create orders

import { NextRequest } from 'next/server';
import { OrderService } from '@/lib/services/order.service';
import { OrderProcessingService } from '@/lib/services/order-processing.service';
import { z } from 'zod';
import { OrderStatus } from '@prisma/client';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { cuidSchema, emailSchema } from '@/lib/validation-utils';

// Validation schema for query parameters - now using shared utilities
const querySchema = z.object({
  storeId: cuidSchema,
  page: z.coerce.number().int().positive().default(1),
  perPage: z.coerce.number().int().positive().max(100).default(20),
  status: z.nativeEnum(OrderStatus).optional(),
  search: z.string().max(200).optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  sortBy: z.enum(['createdAt', 'totalAmount', 'orderNumber']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// Validation schema for order creation - now using shared utilities
const createOrderSchema = z.object({
  customerEmail: emailSchema,
  customerName: z.string().min(1),
  customerPhone: z.string().regex(/^\+?[0-9]{10,15}$/, 'Invalid phone number format'),
  shippingAddress: z.string().min(5),
  billingAddress: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: cuidSchema,
        variantId: cuidSchema.optional(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
  paymentMethod: z.enum(['STRIPE', 'BKASH', 'CASH_ON_DELIVERY']),
  shippingMethod: z.string().optional(),
  notes: z.string().optional(),
});

// GET /api/orders - List orders
export const GET = apiHandler(
  { permission: 'orders:read' },
  async (request: NextRequest) => {
    // Parse and validate query parameters
    const { searchParams } = new URL(request.url);
    const params = querySchema.parse(Object.fromEntries(searchParams));

    // Convert date strings to Date objects
    const queryParams = {
      storeId: params.storeId,
      page: params.page,
      perPage: params.perPage,
      status: params.status,
      search: params.search,
      dateFrom: params.dateFrom ? new Date(params.dateFrom) : undefined,
      dateTo: params.dateTo ? new Date(params.dateTo) : undefined,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
    };

    // Fetch orders
    const orderService = OrderService.getInstance();
    const result = await orderService.listOrders(queryParams);

    // Transform orders to include customer name and email
    const transformedOrders = result.orders.map((order) => ({
      ...order,
      customerName: order.Customer
        ? `${order.Customer.firstName} ${order.Customer.lastName}`.trim()
        : order.customerName || 'Guest',
      customerEmail: order.Customer?.email || order.customerEmail || 'N/A',
    }));

    return createSuccessResponse({
      orders: transformedOrders,
      pagination: result.pagination,
    });
  }
);

// POST /api/orders - Create new order
export const POST = apiHandler(
  { permission: 'orders:create' },
  async (request: NextRequest) => {
    // Note: This route expects storeId from headers for backwards compatibility
    // Future: Consider migrating to query params like other routes for consistency
    const storeId = request.headers.get('x-store-id');
    const idempotencyKey = request.headers.get('idempotency-key');

    if (!storeId) {
      return createErrorResponse('Store required (x-store-id header)', 400);
    }

    // Verify store access using our optimized helper
    const { verifyStoreAccess, getCurrentUser } = await import('@/lib/get-current-user');
    const [hasAccess, user] = await Promise.all([
      verifyStoreAccess(storeId),
      getCurrentUser(),
    ]);
    
    if (!hasAccess) {
      return createErrorResponse('Access denied. You do not have access to this store.', 403);
    }

    if (!user?.id) {
      return createErrorResponse('User ID not found in session', 401);
    }

    try {
      const body = await request.json();
      const data = createOrderSchema.parse(body);

      const service = new OrderProcessingService();
      const order = await service.createOrder(
        data,
        storeId,
        user.id,
        idempotencyKey || undefined
      );

      return createSuccessResponse(order, 201);
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        return createErrorResponse('Validation error', 400);
      }
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      if (errorMessage.includes('Insufficient stock')) {
        return createErrorResponse(errorMessage, 409);
      }
      if (errorMessage.includes('Product not found')) {
        return createErrorResponse(errorMessage, 404);
      }
      if (errorMessage.includes('does not belong to store')) {
        return createErrorResponse(errorMessage, 403);
      }
      
      throw error; // Let apiHandler catch and log
    }
  }
);

