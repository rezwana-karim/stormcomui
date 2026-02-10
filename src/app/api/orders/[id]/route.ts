// src/app/api/orders/[id]/route.ts
// Order Detail API Routes - Get, Update Status

import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { OrderService } from '@/lib/services/order.service';
import { OrderStatus } from '@prisma/client';
import { z } from 'zod';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// Validation schema
const getOrderQuerySchema = z.object({
  storeId: cuidSchema,
});

// GET /api/orders/[id] - Get order by ID
export const GET = apiHandler(
  {
    permission: 'orders:read',
  },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { searchParams } = new URL(request.url);
    
    // Validate query params
    const { storeId } = getOrderQuerySchema.parse({
      storeId: searchParams.get('storeId'),
    });

    const orderService = OrderService.getInstance();
    const order = await orderService.getOrderById(params.id, storeId);

    if (!order) {
      return createErrorResponse('Order not found', 404);
    }

    // Transform OrderItem to items for client compatibility
    const transformedOrder = {
      ...order,
      items: order.OrderItem?.map((item) => ({
        id: item.id,
        productName: item.productName,
        variantName: item.variantName,
        sku: item.sku,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.subtotal,
        taxAmount: item.taxAmount,
        discountAmount: item.discountAmount,
        totalAmount: item.totalAmount,
        Product: item.Product,
        ProductVariant: item.ProductVariant,
      })) || [],
    };

    return createSuccessResponse(transformedOrder);
  }
);

// Validation schema for PATCH request
const updateOrderSchema = z.object({
  storeId: cuidSchema,
  newStatus: z.nativeEnum(OrderStatus).optional(),
  trackingNumber: z.string().optional(),
  trackingUrl: z.string().url().optional(),
  adminNote: z.string().optional(),
}).refine(
  (data) => data.newStatus || data.trackingNumber || data.trackingUrl,
  { message: 'Either newStatus, trackingNumber, or trackingUrl must be provided' }
);

// PATCH /api/orders/[id] - Update order status
export const PATCH = apiHandler(
  {
    permission: 'orders:update',
  },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const body = await request.json();
    
    // Validate request body
    const validated = updateOrderSchema.parse(body);

    const orderService = OrderService.getInstance();
    const order = await orderService.updateOrderStatus({
      orderId: params.id,
      storeId: validated.storeId,
      newStatus: validated.newStatus,
      trackingNumber: validated.trackingNumber,
      trackingUrl: validated.trackingUrl,
      adminNote: validated.adminNote,
    });

    // Transform OrderItem to items for client compatibility
    const transformedOrder = {
      ...order,
      items: order.OrderItem?.map((item) => ({
        id: item.id,
        productName: item.productName,
        variantName: item.variantName,
        sku: item.sku,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.subtotal,
        taxAmount: item.taxAmount,
        discountAmount: item.discountAmount,
        totalAmount: item.totalAmount,
        Product: item.Product,
        ProductVariant: item.ProductVariant,
      })) || [],
    };

    return createSuccessResponse(transformedOrder);
  }
);

// DELETE /api/orders/[id] - Delete order (soft delete)
export const DELETE = apiHandler(
  {
    permission: 'orders:delete',
  },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { searchParams } = new URL(request.url);
    
    // Validate query params
    const { storeId } = getOrderQuerySchema.parse({
      storeId: searchParams.get('storeId'),
    });

    const orderService = OrderService.getInstance();
    await orderService.deleteOrder(params.id, storeId);

    return createSuccessResponse({ success: true });
  }
);
