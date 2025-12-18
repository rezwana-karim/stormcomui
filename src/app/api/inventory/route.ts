// src/app/api/inventory/route.ts
// Inventory Management API Endpoints

import { NextRequest } from 'next/server';
import { InventoryService } from '@/lib/services/inventory.service';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';

// GET /api/inventory - Retrieve inventory levels with filters
export const GET = apiHandler(
  { permission: 'inventory:read', requireStore: true },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId')!; // Already validated by middleware
    const search = searchParams.get('search') || undefined;
    const categoryId = searchParams.get('categoryId') || undefined;
    const brandId = searchParams.get('brandId') || undefined;
    const lowStockOnly = searchParams.get('lowStockOnly') === 'true';
    
    const { page, perPage } = parsePaginationParams(searchParams, 20, 100);

    // Fetch inventory levels
    const inventoryService = InventoryService.getInstance();
    const { items, total } = await inventoryService.getInventoryLevels(storeId, {
      search,
      categoryId,
      brandId,
      lowStockOnly,
      page,
      perPage,
    });

    const totalPages = Math.ceil(total / perPage);

    return createSuccessResponse({
      data: items,
      meta: {
        page,
        perPage,
        total,
        totalPages,
      },
    });
  }
);
