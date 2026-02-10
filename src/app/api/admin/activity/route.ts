/**
 * Admin Activity Logs API
 */

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiHandler, parsePaginationParams, createSuccessResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'admin:activity:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 50, 100);
    const userId = searchParams.get('userId') || undefined;
    const action = searchParams.get('action') as 'CREATE' | 'UPDATE' | 'DELETE' | undefined;
    const entityType = searchParams.get('resource') || undefined;

    const whereClause: Record<string, unknown> = {};
    if (userId) whereClause.userId = userId;
    if (action) whereClause.action = action;
    if (entityType) whereClause.entityType = entityType;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where: whereClause,
        include: {
          user: { select: { id: true, name: true, email: true } },
          store: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma.auditLog.count({ where: whereClause }),
    ]);

    const activities = logs.map((log) => ({
      id: log.id,
      userId: log.userId,
      userName: log.user?.name || log.user?.email || 'Unknown',
      action: log.action.toLowerCase(),
      resource: log.entityType,
      resourceId: log.entityId,
      details: `${log.action} ${log.entityType}`,
      ip: log.ipAddress || 'N/A',
      userAgent: log.userAgent || 'N/A',
      timestamp: log.createdAt,
      changes: log.changes,
      store: log.store?.name,
    }));

    return createSuccessResponse({
      activities,
      meta: { total, page, limit: perPage, totalPages: Math.ceil(total / perPage) },
    });
  }
);

