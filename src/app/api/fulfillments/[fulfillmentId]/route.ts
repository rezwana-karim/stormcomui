/**
 * Fulfillment Status Update API Route
 * 
 * Handles updating fulfillment status (e.g., SHIPPED, DELIVERED).
 * Auto-updates order status based on fulfillment status.
 * 
 * @module app/api/fulfillments/[fulfillmentId]/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { OrderService } from '@/lib/services/order.service';
import { prisma } from '@/lib/prisma';
import { FulfillmentStatus } from '@prisma/client';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ fulfillmentId: string }>;
};

/**
 * Fulfillment update schema
 */
const UpdateFulfillmentSchema = z.object({
  storeId: z.string().cuid(),
  status: z.nativeEnum(FulfillmentStatus),
});

/**
 * PATCH /api/fulfillments/[fulfillmentId]
 * 
 * Update fulfillment status
 * 
 * @returns 200 - Fulfillment updated successfully
 * @returns 401 - Unauthorized
 * @returns 400 - Bad Request
 * @returns 404 - Fulfillment not found
 * @returns 500 - Internal Server Error
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const params = await context.params;
    const body = await request.json();

    const validationResult = UpdateFulfillmentSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: 'Invalid request data',
          details: validationResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { storeId, status } = validationResult.data;

    // Verify user has access to this store
    const store = await prisma.store.findFirst({
      where: {
        id: storeId,
        OR: [
          { organization: { memberships: { some: { userId: session.user.id } } } },
          { staff: { some: { userId: session.user.id, isActive: true } } },
        ],
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Access denied. You do not have access to this store.' },
        { status: 403 }
      );
    }

    // Update fulfillment status
    const orderService = OrderService.getInstance();
    const fulfillment = await orderService.updateFulfillmentStatus({
      fulfillmentId: params.fulfillmentId,
      storeId,
      status,
    });

    return NextResponse.json({
      data: fulfillment,
      message: 'Fulfillment status updated successfully',
    });
  } catch (error) {
    console.error('Error updating fulfillment:', error);

    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    return NextResponse.json({ error: 'Failed to update fulfillment' }, { status: 500 });
  }
}
