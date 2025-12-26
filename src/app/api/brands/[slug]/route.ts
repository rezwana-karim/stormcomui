/**
 * Brand Detail API Routes
 * 
 * GET /api/brands/[slug] - Get brand by slug
 * PATCH /api/brands/[slug] - Update brand
 * DELETE /api/brands/[slug] - Delete brand
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { BrandService } from '@/lib/services/brand.service';
import { getCurrentStoreId } from '@/lib/get-current-user';

type RouteContext = {
  params: Promise<{ slug: string }>;
};

const slugSchema = z.object({
  slug: z.string().min(1),
});

export const GET = apiHandler(
  { permission: 'brands:read' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { slug } = slugSchema.parse({ slug: params.slug });

    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return createErrorResponse('No store found for user', 400);
    }

    const brandService = BrandService.getInstance();
    const brand = await brandService.getBrandBySlug(slug, storeId);

    if (!brand) {
      return createErrorResponse('Brand not found', 404);
    }

    return createSuccessResponse(brand);
  }
);

export const PATCH = apiHandler(
  { permission: 'brands:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { slug } = slugSchema.parse({ slug: params.slug });

    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return createErrorResponse('No store found for user', 400);
    }

    const body = await request.json();
    const brandService = BrandService.getInstance();

    const existing = await brandService.getBrandBySlug(slug, storeId);
    if (!existing) {
      return createErrorResponse('Brand not found', 404);
    }

    const updated = await brandService.updateBrand(
      existing.id,
      storeId,
      body
    );

    return createSuccessResponse(updated);
  }
);

export const DELETE = apiHandler(
  { permission: 'brands:delete' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { slug } = slugSchema.parse({ slug: params.slug });

    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return createErrorResponse('No store found for user', 400);
    }

    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    const brandService = BrandService.getInstance();
    const existing = await brandService.getBrandBySlug(slug, storeId);
    if (!existing) {
      return createErrorResponse('Brand not found', 404);
    }

    if (force) {
      await brandService.permanentlyDeleteBrand(existing.id, storeId);
    } else {
      await brandService.deleteBrand(existing.id, storeId);
    }

    return createSuccessResponse({ success: true });
  }
);
