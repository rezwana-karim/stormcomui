// src/app/api/products/[id]/store/route.ts
// Get product's store ID - used by edit form to select correct store

import type { NextRequest as _NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET /api/products/[id]/store - Get product's store ID
export const GET = apiHandler(
  { permission: 'products:read' },
  async (request, context) => {
    const params = await (context as RouteContext).params;
    const { id } = z.object({ id: cuidSchema }).parse(params);

    // Get minimal product info - just the storeId
    const product = await prisma.product.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: {
        id: true,
        storeId: true,
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    return createSuccessResponse({
      productId: product.id,
      storeId: product.storeId,
      store: product.store,
    });
  }
);
