/**
 * Category Detail API Routes
 * 
 * GET /api/categories/[slug] - Get category by slug
 * PATCH /api/categories/[slug] - Update category
 * DELETE /api/categories/[slug] - Delete category
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { CategoryService } from '@/lib/services/category.service';
import { getCurrentStoreId } from '@/lib/get-current-user';

type RouteContext = {
  params: Promise<{ slug: string }>;
};

const slugSchema = z.object({
  slug: z.string().min(1),
});

export const GET = apiHandler(
  { permission: 'categories:read' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { slug } = slugSchema.parse({ slug: params.slug });

    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return createErrorResponse('No store found for user', 400);
    }

    const categoryService = CategoryService.getInstance();
    const category = await categoryService.getCategoryBySlug(slug, storeId);

    if (!category) {
      return createErrorResponse('Category not found', 404);
    }

    return createSuccessResponse(category);
  }
);

export const PATCH = apiHandler(
  { permission: 'categories:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { slug } = slugSchema.parse({ slug: params.slug });

    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return createErrorResponse('No store found for user', 400);
    }

    const body = await request.json();
    const categoryService = CategoryService.getInstance();

    const existing = await categoryService.getCategoryBySlug(slug, storeId);
    if (!existing) {
      return createErrorResponse('Category not found', 404);
    }

    const updated = await categoryService.updateCategory(
      existing.id,
      storeId,
      body
    );

    return createSuccessResponse(updated);
  }
);

export const DELETE = apiHandler(
  { permission: 'categories:delete' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { slug } = slugSchema.parse({ slug: params.slug });

    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return createErrorResponse('No store found for user', 400);
    }

    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    const categoryService = CategoryService.getInstance();
    const existing = await categoryService.getCategoryBySlug(slug, storeId);
    if (!existing) {
      return createErrorResponse('Category not found', 404);
    }

    if (force) {
      await categoryService.permanentlyDeleteCategory(existing.id, storeId);
    } else {
      await categoryService.deleteCategory(existing.id, storeId);
    }

    return createSuccessResponse({ success: true });
  }
);
