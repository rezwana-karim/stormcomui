// src/app/api/categories/route.ts
// Categories API Routes - List and Create

import { NextRequest, NextResponse } from 'next/server';
import { CategoryService } from '@/lib/services/category.service';
import { getCurrentStoreId } from '@/lib/get-current-user';
import { z } from 'zod';
import { 
  apiHandler, 
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';

// GET /api/categories - List categories
export const GET = apiHandler(
  { permission: 'categories:read' },
  async (request: NextRequest) => {
    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return createErrorResponse('No store found for user', 400);
    }

    const { searchParams } = new URL(request.url);
    const categoryService = CategoryService.getInstance();
    
    const { page, perPage } = parsePaginationParams(searchParams, 50, 100);
    
    const result = await categoryService.getCategories(
      storeId,
      {
        search: searchParams.get('search') || undefined,
        isPublished: searchParams.get('isPublished') === 'true' ? true 
                    : searchParams.get('isPublished') === 'false' ? false 
                    : undefined,
        parentId: searchParams.get('parentId') || undefined,
        sortBy: (searchParams.get('sortBy') as 'name' | 'sortOrder' | 'createdAt' | 'updatedAt' | undefined) || 'sortOrder',
        sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc' | undefined) || 'asc',
      },
      page,
      perPage
    );

    return createSuccessResponse(result);
  }
);

// POST /api/categories - Create category
export const POST = apiHandler(
  { permission: 'categories:create' },
  async (request: NextRequest) => {
    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return createErrorResponse('No store found for user', 400);
    }

    const body = await request.json();
    
    try {
      const categoryService = CategoryService.getInstance();
      const category = await categoryService.createCategory(storeId, body);

      return createSuccessResponse(category, 201);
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
