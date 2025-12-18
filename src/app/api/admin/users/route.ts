/**
 * Admin Users API
 */

import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { AccountStatus } from '@prisma/client';
import { apiHandler, parsePaginationParams, createSuccessResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'admin:users:read' },
  async (request: NextRequest) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);

    const currentUser = await prisma.user.findUnique({
      where: { id: session?.user?.id! },
      select: { isSuperAdmin: true },
    });

    if (!currentUser?.isSuperAdmin) {
      const { createErrorResponse } = await import('@/lib/api-middleware');
      return createErrorResponse('Forbidden - Super Admin access required', 403);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 20, 100);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') as AccountStatus | null;

    const whereClause: Record<string, unknown> = {};

    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { businessName: { contains: search } },
      ];
    }

    if (status && Object.values(AccountStatus).includes(status)) {
      whereClause.accountStatus = status;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          emailVerified: true,
          isSuperAdmin: true,
          accountStatus: true,
          businessName: true,
          businessCategory: true,
          phoneNumber: true,
          createdAt: true,
          updatedAt: true,
          approvedAt: true,
          memberships: { select: { role: true, organizationId: true } },
          storeStaff: { select: { role: true, storeId: true, isActive: true } },
        },
        skip: (page - 1) * perPage,
        take: perPage,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where: whereClause }),
    ]);

    return createSuccessResponse({
      data: users,
      meta: { page, perPage, total, totalPages: Math.ceil(total / perPage) },
    });
  }
);
