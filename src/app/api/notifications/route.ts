/**
 * GET /api/notifications
 * 
 * List user notifications (orders, updates, alerts)
 * 
 * @requires Authentication
 * @returns Paginated list of notifications
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import {
  apiHandler,
  parsePaginationParams,
  createSuccessResponse,
} from '@/lib/api-middleware';

const QuerySchema = z.object({
  page: z.preprocess(
    (val) => (val === null || val === '' ? undefined : val),
    z.coerce.number().min(1).default(1)
  ),
  limit: z.preprocess(
    (val) => (val === null || val === '' ? undefined : val),
    z.coerce.number().min(1).max(100).default(20)
  ),
  type: z.string().nullish(),
  unreadOnly: z.string().nullish().transform(val => val === 'true'),
});

export const GET = apiHandler(
  { permission: 'notifications:read' },
  async (request: NextRequest) => {
    const { getServerSession } = await import('next-auth/next');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id!;

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const validation = QuerySchema.safeParse({
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
      type: searchParams.get('type'),
      unreadOnly: searchParams.get('unreadOnly'),
    });

    if (!validation.success) {
      const { parsePaginationParams } = await import('@/lib/api-middleware');
      const { page, perPage } = parsePaginationParams(searchParams, 20, 100);
      
      // Fallback to simple pagination
      const whereClause: Record<string, unknown> = { userId };
      const skip = (page - 1) * perPage;

      const [notifications, total, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          skip,
          take: perPage,
        }),
        prisma.notification.count({ where: whereClause }),
        prisma.notification.count({ where: { userId, read: false } }),
      ]);

      return createSuccessResponse({
        data: notifications,
        meta: {
          page,
          limit: perPage,
          total,
          unreadCount,
          totalPages: Math.ceil(total / perPage),
        },
      });
    }

    const { page, limit, type, unreadOnly } = validation.data;
    const skip = (page - 1) * limit;

    // Build where clause
    const whereClause: Record<string, unknown> = { userId };
    if (type) whereClause.type = type;
    if (unreadOnly) whereClause.read = false;

    // Get notifications
    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.notification.count({ where: whereClause }),
      prisma.notification.count({ where: { userId, read: false } }),
    ]);

    return createSuccessResponse({
      data: notifications,
      meta: {
        page,
        limit,
        total,
        unreadCount,
        totalPages: Math.ceil(total / limit),
      },
    });
  }
);
