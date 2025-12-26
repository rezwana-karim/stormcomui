/**
 * PATCH /api/orders/[id]/status
 * 
 * Updates order status with state machine validation.
 * Optionally accepts tracking information and admin notes.
 * 
 * @requires Authentication (Store Admin)
 * @returns {OrderResponse} Updated order details
 */

import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { z } from 'zod';
import { OrderService } from '@/lib/services/order.service';
import { OrderStatus } from '@prisma/client';

// Validation schema
const updateStatusSchema = z.object({
  storeId: cuidSchema,
  status: z.nativeEnum(OrderStatus),
  trackingNumber: z.string().max(100).optional(),
  trackingUrl: z.string().url().max(500).optional(),
  adminNote: z.string().max(1000).optional(),
});

export const PATCH = apiHandler(
  {
    permission: 'orders:update',
  },
  async (request: NextRequest, context) => {
    // Extract params
    const { id: orderId } = await (context as { params: Promise<{ id: string }> }).params;

    // Parse and validate request body
    const body = await request.json();
    const validatedData = updateStatusSchema.parse(body);

    // Update order status
    const orderService = OrderService.getInstance();
    const updatedOrder = await orderService.updateOrderStatus({
      orderId,
      storeId: validatedData.storeId,
      newStatus: validatedData.status,
      trackingNumber: validatedData.trackingNumber,
      trackingUrl: validatedData.trackingUrl,
      adminNote: validatedData.adminNote,
    });

    return createSuccessResponse({
      success: true,
      data: updatedOrder,
      message: 'Order status updated successfully',
    });
  }
);
