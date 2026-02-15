/**
 * Admin Pending Users API
 * 
 * GET /api/admin/users/pending - List all pending users awaiting approval
 */

import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import prisma from '@/lib/prisma';

export const GET = apiHandler(
  { permission: 'admin:users:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';

    const skip = (page - 1) * limit;

    const searchCondition = search
      ? {
          OR: [
            { name: { contains: search } },
            { email: { contains: search } },
            { businessName: { contains: search } },
          ],
        }
      : {};

    const total = await prisma.user.count({
      where: {
        accountStatus: 'PENDING',
        ...searchCondition,
      },
    });

    const pendingUsers = await prisma.user.findMany({
      where: {
        accountStatus: 'PENDING',
        ...searchCondition,
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        accountStatus: true,
        businessName: true,
        businessDescription: true,
        businessCategory: true,
        phoneNumber: true,
        emailVerified: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    return createSuccessResponse({
      data: pendingUsers,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  }
);

