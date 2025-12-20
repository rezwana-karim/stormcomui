// src/app/api/orders/check-updates/route.ts
// Lightweight endpoint to check if new orders exist since a given timestamp

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { checkPermission } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Validation schema for query parameters
const querySchema = z.object({
  storeId: z.string().cuid('Invalid store ID'),
  since: z.string().datetime('Invalid timestamp format'),
});

/**
 * GET /api/orders/check-updates
 * Check if new orders exist since a given timestamp
 * 
 * Query Parameters:
 * - storeId: string (CUID) - Required
 * - since: string (ISO 8601 datetime) - Required
 * 
 * Response:
 * {
 *   hasNewOrders: boolean,
 *   latestOrderCreatedAt: string | null,
 *   newOrdersCount: number
 * }
 */
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check permission for reading orders
    const hasPermission = await checkPermission('orders:read');
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Access denied. You do not have permission to view orders.' },
        { status: 403 }
      );
    }

    // Parse and validate query parameters
    const { searchParams } = new URL(request.url);
    const rawParams = {
      storeId: searchParams.get('storeId'),
      since: searchParams.get('since'),
    };

    // Validate required parameters
    if (!rawParams.storeId || !rawParams.since) {
      return NextResponse.json(
        { 
          error: 'Missing required parameters', 
          details: 'Both storeId and since are required' 
        },
        { status: 400 }
      );
    }

    const params = querySchema.parse(rawParams);
    const sinceDate = new Date(params.since);

    // Verify the store exists and user has access
    const store = await prisma.store.findFirst({
      where: {
        id: params.storeId,
        deletedAt: null,
        organization: {
          memberships: {
            some: {
              userId: session.user.id,
            },
          },
        },
      },
      select: { id: true },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found or access denied' },
        { status: 404 }
      );
    }

    // Query for new orders created after the 'since' timestamp
    // This is a lightweight query that only counts and gets max timestamp
    const [newOrdersCount, latestOrder] = await Promise.all([
      prisma.order.count({
        where: {
          storeId: params.storeId,
          createdAt: {
            gt: sinceDate,
          },
        },
      }),
      prisma.order.findFirst({
        where: {
          storeId: params.storeId,
        },
        select: {
          createdAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
    ]);

    const hasNewOrders = newOrdersCount > 0;
    const latestOrderCreatedAt = latestOrder?.createdAt.toISOString() || null;

    return NextResponse.json({
      hasNewOrders,
      latestOrderCreatedAt,
      newOrdersCount,
    });
  } catch (error) {
    console.error('GET /api/orders/check-updates error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to check for order updates' },
      { status: 500 }
    );
  }
}
