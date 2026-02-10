// src/app/api/products/route.ts
// Products API Routes - List and Create

import { NextRequest } from 'next/server';
import { ProductService } from '@/lib/services/product.service';
import { z } from 'zod';
import { 
  apiHandler, 
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';

// GET /api/products - List products with pagination and filtering
export const GET = apiHandler(
  { permission: 'products:read', requireStore: true },
  async (request: NextRequest) => {
    // Get storeId from query params (already validated by middleware)
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId')!;

    // Parse pagination parameters using utility
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);
    
    // Parse filter parameters
    const filters = {
      search: searchParams.get('search') || undefined,
      categoryId: searchParams.get('categoryId') || undefined,
      brandId: searchParams.get('brandId') || undefined,
      status: searchParams.get('status') as 'DRAFT' | 'ACTIVE' | 'ARCHIVED' | undefined,
      isFeatured: searchParams.get('isFeatured') === 'true' ? true 
                 : searchParams.get('isFeatured') === 'false' ? false 
                 : undefined,
      minPrice: searchParams.get('minPrice') ? parseFloat(searchParams.get('minPrice')!) : undefined,
      maxPrice: searchParams.get('maxPrice') ? parseFloat(searchParams.get('maxPrice')!) : undefined,
      inventoryStatus: (searchParams.get('inventoryStatus') as 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'DISCONTINUED' | null) || undefined,
      sortBy: (searchParams.get('sortBy') as 'name' | 'price' | 'createdAt' | 'updatedAt' | null) || 'createdAt',
      sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
    };

    const productService = ProductService.getInstance();
    const result = await productService.getProducts(
      storeId,
      filters,
      page,
      perPage
    );

    return createSuccessResponse(result);
  }
);

// POST /api/products - Create new product
export const POST = apiHandler(
  { permission: 'products:create' },
  async (request: NextRequest) => {
    const body = await request.json();
    
    // Get storeId from request body
    // Security: storeId is accepted from client but VERIFIED against user's organization membership
    const storeId = body.storeId as string | undefined;
    
    if (!storeId) {
      return createErrorResponse('storeId is required', 400);
    }

    // Verify store access manually since storeId is in body, not query params
    const { verifyStoreAccess } = await import('@/lib/get-current-user');
    const hasStoreAccess = await verifyStoreAccess(storeId);
    if (!hasStoreAccess) {
      return createErrorResponse(
        'Access denied. You do not have permission to create products in this store.',
        403
      );
    }

    try {
      const productService = ProductService.getInstance();
      const product = await productService.createProduct(storeId, body);

      return createSuccessResponse(product, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        // Return detailed validation errors
        const fieldErrors = error.flatten().fieldErrors;
        const formattedErrors = Object.entries(fieldErrors)
          .map(([field, messages]) => `${field}: ${(messages as string[]).join(', ')}`)
          .join('; ');
        return createErrorResponse(`Validation error: ${formattedErrors}`, 400);
      }
      
      if (error instanceof Error) {
        return createErrorResponse(error.message, 400);
      }

      throw error; // Let apiHandler catch and log
    }
  }
);

