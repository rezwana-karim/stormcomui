// src/app/api/orders/check-updates/route.ts
// Lightweight endpoint to check if new orders exist since a given timestamp
// OPTIMIZED: Uses minimal database queries for polling to prevent quota exhaustion

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Validation schema for query parameters
const querySchema = z.object({
  storeId: z.string().min(1),
  since: z.string().datetime('Invalid timestamp format'),
});

// Simple in-memory cache for store access checks
// Reduces database queries for repeated polling from same user
const storeAccessCache = new Map<string, { hasAccess: boolean; timestamp: number }>();
const CACHE_TTL = 60000; // 1 minute cache

async function checkStoreAccess(userId: string, storeId: string): Promise<boolean> {
  const cacheKey = `${userId}:${storeId}`;
  const cached = storeAccessCache.get(cacheKey);
  
  // Return cached result if still valid
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.hasAccess;
  }
  
  // Single optimized query to check access
  // Checks: super admin OR organization member OR store staff
  const accessCheck = await prisma.$queryRaw<{ hasAccess: boolean }[]>`
    SELECT EXISTS(
      SELECT 1 FROM "User" WHERE id = ${userId} AND "isSuperAdmin" = true
      UNION ALL
      SELECT 1 FROM "StoreStaff" WHERE "userId" = ${userId} AND "storeId" = ${storeId} AND "isActive" = true
      UNION ALL
      SELECT 1 FROM "Membership" m 
      JOIN "Organization" o ON m."organizationId" = o.id 
      JOIN "Store" s ON s."organizationId" = o.id 
      WHERE m."userId" = ${userId} AND s.id = ${storeId}
    ) as "hasAccess"
  `;
  
  const hasAccess = accessCheck[0]?.hasAccess ?? false;
  
  // Cache the result
  storeAccessCache.set(cacheKey, { hasAccess, timestamp: Date.now() });
  
  return hasAccess;
}

/**
 * GET /api/orders/check-updates
 * LIGHTWEIGHT polling endpoint to check if new orders exist since a given timestamp
 * 
 * OPTIMIZATIONS:
 * - Skips heavy middleware (getUserContext, checkPermission)
 * - Uses cached store access checks
 * - Single optimized count query
 * - No permission logging for polling endpoints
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
export async function GET(request: Request) {
  try {
    // Quick session check (lightweight, uses JWT)
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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
        { error: 'Both storeId and since are required' },
        { status: 400 }
      );
    }

    const params = querySchema.parse(rawParams);
    const sinceDate = new Date(params.since);

    // Use cached store access check
    const hasStoreAccess = await checkStoreAccess(session.user.id, params.storeId);
    if (!hasStoreAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // SINGLE optimized query: count new orders and get latest timestamp in one query
    // This replaces two separate queries with one aggregation query
    const result = await prisma.order.aggregate({
      where: {
        storeId: params.storeId,
        createdAt: {
          gt: sinceDate,
        },
      },
      _count: {
        id: true,
      },
      _max: {
        createdAt: true,
      },
    });

    const newOrdersCount = result._count.id;
    const hasNewOrders = newOrdersCount > 0;
    const latestOrderCreatedAt = result._max.createdAt?.toISOString() || null;

    return NextResponse.json({
      hasNewOrders,
      latestOrderCreatedAt,
      newOrdersCount,
    });
  } catch (error) {
    console.error('Error checking order updates:', error);
    return NextResponse.json(
      { error: 'Failed to check for updates' },
      { status: 500 }
    );
  }
}

