/**
 * Order Cancel API Route
 * 
 * Handles order cancellation with inventory restoration.
 * 
 * @module app/api/orders/[id]/cancel/route
 */

import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { OrderService } from '@/lib/services/order.service';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * Cancel order schema
 */
const CancelOrderSchema = z.object({
  storeId: cuidSchema,
  reason: z.string().optional(),
});

/**
 * POST /api/orders/[id]/cancel
 * 
 * Cancel an order and restore inventory
 * 
 * @returns 200 - Order canceled successfully
 * @returns 401 - Unauthorized
 * @returns 400 - Bad Request
 * @returns 404 - Order not found
 * @returns 500 - Internal Server Error
 */
export const POST = apiHandler(
  {
    permission: 'orders:update',
  },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const body = await request.json();

    // Validate request body
    const { storeId, reason } = CancelOrderSchema.parse(body);

    const orderService = OrderService.getInstance();
    const order = await orderService.cancelOrder(params.id, storeId, reason);

    return createSuccessResponse(
      { data: order, message: 'Order canceled successfully' }
    );
  }
);
