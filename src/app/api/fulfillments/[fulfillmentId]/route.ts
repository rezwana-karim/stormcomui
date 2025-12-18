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
import { apiHandler } from '@/lib/api-middleware';
import { OrderService } from '@/lib/services/order.service';
import { prisma } from '@/lib/prisma';
import { cuidSchema } from '@/lib/validation-utils';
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
  storeId: cuidSchema,
  status: z.nativeEnum(FulfillmentStatus),
});

/**
 * PATCH /api/fulfillments/[fulfillmentId]
 * 
 * Update fulfillment status
 */
export const PATCH = apiHandler({}, async (
  request: NextRequest,
  context?: RouteContext
) => {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const params = await (context?.params || Promise.resolve({ fulfillmentId: '' }));
  const fulfillmentId = cuidSchema.parse(params.fulfillmentId);
  const body = await request.json();

  const { storeId, status } = UpdateFulfillmentSchema.parse(body);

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
    fulfillmentId,
    storeId,
    status,
  });

  return NextResponse.json({
    data: fulfillment,
    message: 'Fulfillment status updated successfully',
  });
});
