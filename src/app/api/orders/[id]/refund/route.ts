/**
 * Order Refund API Route
 * 
 * Handles order refunds with inventory restoration.
 * 
 * @module app/api/orders/[id]/refund/route
 */

import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { OrderService } from '@/lib/services/order.service';
import { OrderProcessingService } from '@/lib/services/order-processing.service';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * Refund order schema
 */
const RefundOrderSchema = z.object({
  storeId: cuidSchema,
  refundAmount: z.number().positive().optional(),
  reason: z.string().optional(),
});

/**
 * POST /api/orders/[id]/refund
 * 
 * Refund an order and restore inventory
 * 
 * @returns 200 - Order refunded successfully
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
    const { storeId, refundAmount, reason } = RefundOrderSchema.parse(body);

    // Get session for userId
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const orderProcessingService = new OrderProcessingService();
    const orderService = OrderService.getInstance();
    
    // Get order to determine refund amount
    const order = await orderService.getOrderById(params.id, storeId);
    if (!order) {
      return createErrorResponse('Order not found', 404);
    }

    const actualRefundAmount = refundAmount || order.totalAmount;
    
    // Process refund with Stripe integration (validation happens in service)
    await orderProcessingService.processRefund(
      params.id,
      storeId,
      actualRefundAmount,
      reason || 'Refund requested',
      session.user.id
    );
    
    // Get updated order
    const updatedOrder = await orderService.getOrderById(params.id, storeId);

    return createSuccessResponse(
      { data: updatedOrder, message: 'Order refunded successfully' }
    );
  }
);
