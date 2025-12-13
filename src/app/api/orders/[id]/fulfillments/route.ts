/**
 * Order Fulfillment API Routes
 * 
 * Handles creating and listing fulfillments for an order.
 * Supports partial shipments and tracking number management.
 * 
 * @module app/api/orders/[id]/fulfillments/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { OrderService } from '@/lib/services/order.service';
import { prisma } from '@/lib/prisma';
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
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const params = await context.params;
    const body = await request.json();

    const validationResult = CreateFulfillmentSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: 'Invalid request data',
          details: validationResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { storeId, trackingNumber, trackingUrl, carrier, items, notes } = validationResult.data;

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

    // Create fulfillment
    const orderService = OrderService.getInstance();
    const fulfillment = await orderService.createFulfillment({
      orderId: params.id,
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
  } catch (error) {
    console.error('Error creating fulfillment:', error);

    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      if (error.message.includes('Cannot fulfill')) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }

    return NextResponse.json({ error: 'Failed to create fulfillment' }, { status: 500 });
  }
}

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
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const params = await context.params;
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    if (!storeId) {
      return NextResponse.json({ error: 'storeId query parameter is required' }, { status: 400 });
    }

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

    // List fulfillments
    const orderService = OrderService.getInstance();
    const fulfillments = await orderService.listFulfillments(params.id, storeId);

    return NextResponse.json({
      data: fulfillments,
    });
  } catch (error) {
    console.error('Error listing fulfillments:', error);

    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    return NextResponse.json({ error: 'Failed to list fulfillments' }, { status: 500 });
  }
}
