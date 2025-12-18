// src/app/api/brands/route.ts
// Brands API Routes - List and Create

import { NextRequest, NextResponse } from 'next/server';
import { BrandService } from '@/lib/services/brand.service';
import { getCurrentStoreId } from '@/lib/get-current-user';
import { z } from 'zod';
import { 
  apiHandler, 
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';

// GET /api/brands - List brands
export const GET = apiHandler(
  { permission: 'brands:read' },
  async (request: NextRequest) => {
    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return createErrorResponse('No store found for user', 400);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 20, 100);

    const brandService = BrandService.getInstance();
    const result = await brandService.getBrands(
      storeId,
      {
        search: searchParams.get('search') || undefined,
        isPublished: searchParams.get('isPublished') === 'true' ? true 
                    : searchParams.get('isPublished') === 'false' ? false 
                    : undefined,
        sortBy: (searchParams.get('sortBy') as 'name' | 'createdAt' | 'updatedAt' | undefined) || 'name',
        sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc' | undefined) || 'asc',
      },
      page,
      perPage
    );

    return createSuccessResponse(result);
  }
);

// POST /api/brands - Create brand
export const POST = apiHandler(
  { permission: 'brands:create' },
  async (request: NextRequest) => {
    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return createErrorResponse('No store found for user', 400);
    }

    const body = await request.json();
    
    try {
      const brandService = BrandService.getInstance();
      const brand = await brandService.createBrand(storeId, body);

      return createSuccessResponse(brand, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse('Validation error', 400);
      }
      
      if (error instanceof Error) {
        return createErrorResponse(error.message, 400);
      }

      throw error; // Let apiHandler catch and log
    }
  }
);
