// src/app/api/orders/check-updates/route.ts
// Lightweight endpoint to check if new orders exist since a given timestamp

import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { verifyStoreAccess } from '@/lib/get-current-user';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Validation schema for query parameters
const querySchema = z.object({
  storeId: cuidSchema,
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
export const GET = apiHandler(
  { permission: 'orders:read' },
  async (request) => {
    // Parse and validate query parameters
    const { searchParams } = new URL(request.url);
    const rawParams = {
      storeId: searchParams.get('storeId'),
      since: searchParams.get('since'),
    };

    // Validate required parameters
    if (!rawParams.storeId || !rawParams.since) {
      throw new Error('Both storeId and since are required');
    }

    const params = querySchema.parse(rawParams);
    const sinceDate = new Date(params.since);

    // Verify user has access to this store
    const hasStoreAccess = await verifyStoreAccess(params.storeId);
    if (!hasStoreAccess) {
      throw new Error('Access denied. You do not have permission to access this store.');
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

    return createSuccessResponse({
      hasNewOrders,
      latestOrderCreatedAt,
      newOrdersCount,
    });
  }
);
