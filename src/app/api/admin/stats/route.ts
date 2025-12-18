/**
 * Admin System Stats API
 */

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'admin:stats:read' },
  async (_request: NextRequest) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);

    const user = await prisma.user.findUnique({
      where: { id: session?.user?.id! },
      select: { isSuperAdmin: true },
    });

    if (!user?.isSuperAdmin) {
      return createErrorResponse('Forbidden - Super Admin access required', 403);
    }

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    const [totalUsers, activeUsers, newUsers, previousNewUsers, pendingUsers, approvedUsers, suspendedUsers, totalStores] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { updatedAt: { gte: thirtyDaysAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } } }),
      prisma.user.count({ where: { accountStatus: 'PENDING' } }),
      prisma.user.count({ where: { accountStatus: 'APPROVED' } }),
      prisma.user.count({ where: { accountStatus: 'SUSPENDED' } }),
      prisma.store.count(),
    ]);

    const stats = {
      users: { total: totalUsers, active: activeUsers, new: newUsers, previousNew: previousNewUsers, pending: pendingUsers, approved: approvedUsers, suspended: suspendedUsers },
      stores: { total: totalStores, active: totalStores },
      growth: {
        users: previousNewUsers > 0 ? ((newUsers - previousNewUsers) / previousNewUsers) * 100 : 0,
      },
    };

    return createSuccessResponse({ data: stats });
  }
);
