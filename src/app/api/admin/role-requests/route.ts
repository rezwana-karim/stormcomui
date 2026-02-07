/**
 * Admin Role Requests API
 */

import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { apiHandler, parsePaginationParams, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'admin:role-requests:read' },
  async (request: NextRequest) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);

    const currentUser = await prisma.User.findUnique({
      where: { id: session!.user!.id },
      select: { isSuperAdmin: true },
    });

    if (!currentUser?.isSuperAdmin) {
      return createErrorResponse('Forbidden - Super Admin access required', 403);
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const storeId = searchParams.get('storeId');
    const search = searchParams.get('search');
    const { page, perPage } = parsePaginationParams(searchParams, 20, 100);

    const whereClause: Record<string, unknown> = {};
    if (status) whereClause.status = status;
    if (storeId) whereClause.storeId = storeId;
    if (search) {
      whereClause.OR = [
        { roleName: { contains: search } },
        { roleDescription: { contains: search } },
        { user: { name: { contains: search } } },
        { user: { email: { contains: search } } },
        { store: { name: { contains: search } } },
      ];
    }

    const [requests, total, counts] = await Promise.all([
      prisma.customRoleRequest.findMany({
        where: whereClause,
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
          store: { select: { id: true, name: true, slug: true } },
          reviewer: { select: { id: true, name: true, email: true } },
          customRole: { select: { id: true, name: true, isActive: true } },
        },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma.customRoleRequest.count({ where: whereClause }),
      prisma.customRoleRequest.groupBy({ by: ['status'], _count: true }),
    ]);

    const statusCounts = { PENDING: 0, APPROVED: 0, REJECTED: 0, CANCELLED: 0, INFO_REQUESTED: 0 };
    counts.forEach(c => { statusCounts[c.status as keyof typeof statusCounts] = c._count; });

    return createSuccessResponse({
      data: requests.map(r => ({
        ...r,
        permissions: JSON.parse(r.permissions),
        modifiedPermissions: r.modifiedPermissions ? JSON.parse(r.modifiedPermissions) : null,
      })),
      meta: { total, page, limit: perPage, totalPages: Math.ceil(total / perPage) },
      counts: statusCounts,
    });
  }
);

