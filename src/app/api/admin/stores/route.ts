// src/app/api/admin/stores/route.ts
import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { apiHandler, parsePaginationParams, createSuccessResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'admin:stores:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 20, 100);
    const search = searchParams.get('search') || undefined;

    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { slug: { contains: search, mode: 'insensitive' as const } },
            { description: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [stores, total] = await Promise.all([
      prisma.Store.findMany({
        where,
        skip: (page - 1) * perPage,
        take: perPage,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          logo: true,
          subscriptionStatus: true,
          createdAt: true,
          organizationId: true,
        },
      }),
      prisma.Store.count({ where }),
    ]);

    return createSuccessResponse({
      data: stores,
      meta: {
        page,
        perPage,
        total,
        totalPages: Math.ceil(total / perPage),
      },
    });
  }
);

