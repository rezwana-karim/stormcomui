/**
 * Order Fulfillment API Routes
 * 
 * Handles creating and listing fulfillments for an order.
 * Supports partial shipments and tracking number management.
 * 
 * @module app/api/orders/[id]/fulfillments/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { verifyStoreAccess } from '@/lib/get-current-user';
import { OrderService } from '@/lib/services/order.service';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * Fulfillment creation schema
 */
const CreateFulfillmentSchema = z.object({
  storeId: z.string().cuid(),
  trackingNumber: z.string().optional(),
  trackingUrl: z
    .string()
    .optional()
    .refine((val) => !val || val === '' || z.string().url().safeParse(val).success, {
      message: 'Must be a valid URL or empty',
    }),
  carrier: z.string().optional(),
  items: z
    .array(
      z.object({
        orderItemId: z.string().cuid(),
        quantity: z.number().int().positive(),
      })
    )
    .optional(),
  notes: z.string().optional(),
});

/**
 * POST /api/orders/[id]/fulfillments
 * 
 * Create a new fulfillment for an order
 * 
 * @returns 201 - Fulfillment created successfully
 * @returns 401 - Unauthorized
 * @returns 400 - Bad Request
 * @returns 404 - Order not found
 * @returns 500 - Internal Server Error
 */
export const POST = apiHandler(
  { permission: 'orders:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { id: orderId } = z.object({ id: cuidSchema }).parse(params);

    const body = await request.json();
    const { storeId, trackingNumber, trackingUrl, carrier, items, notes } = CreateFulfillmentSchema.parse(body);

    // Verify user has access to this store
    const hasStoreAccess = await verifyStoreAccess(storeId);
    if (!hasStoreAccess) {
      throw new Error('Access denied. You do not have permission to access this store.');
    }

    // Create fulfillment
    const orderService = OrderService.getInstance();
    const fulfillment = await orderService.createFulfillment({
      orderId,
      storeId,
      trackingNumber,
      trackingUrl,
      carrier,
      items,
      notes,
    });

    return NextResponse.json(
      {
        data: fulfillment,
        message: 'Fulfillment created successfully',
      },
      { status: 201 }
    );
  }
);

/**
 * GET /api/orders/[id]/fulfillments
 * 
 * List all fulfillments for an order
 * 
 * @returns 200 - List of fulfillments
 * @returns 401 - Unauthorized
 * @returns 404 - Order not found
 * @returns 500 - Internal Server Error
 */
export const GET = apiHandler(
  { permission: 'orders:read' },
  async (request, context) => {
    const params = await (context as RouteContext).params;
    const { id: orderId } = z.object({ id: cuidSchema }).parse(params);

    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    if (!storeId) {
      throw new Error('storeId query parameter is required');
    }

    // Verify user has access to this store
    const hasStoreAccess = await verifyStoreAccess(storeId);
    if (!hasStoreAccess) {
      throw new Error('Access denied. You do not have permission to access this store.');
    }

    // List fulfillments
    const orderService = OrderService.getInstance();
    const fulfillments = await orderService.listFulfillments(orderId, storeId);

    return createSuccessResponse({ data: fulfillments });
  }
);
