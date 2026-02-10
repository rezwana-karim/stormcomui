// src/app/api/inventory/low-stock/route.ts
// Low Stock Alerts API Endpoint

import { NextRequest } from 'next/server';
import { InventoryService } from '@/lib/services/inventory.service';
import { z } from 'zod';
import {
  apiHandler,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

const QuerySchema = z.object({
  storeId: cuidSchema,
  threshold: z.number().int().positive().optional(),
});

/**
 * GET /api/inventory/low-stock - Get products with low stock
 * 
 * Query parameters:
 * - storeId (required): Store ID to filter by
 * - threshold (optional): Custom low stock threshold (default: uses product's threshold)
 */
export const GET = apiHandler(
  { permission: 'inventory:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    const threshold = searchParams.get('threshold');

    const { storeId: validatedStoreId, threshold: validatedThreshold } = QuerySchema.parse({
      storeId,
      threshold: threshold ? parseInt(threshold, 10) : undefined,
    });

    const inventoryService = InventoryService.getInstance();
    const items = await inventoryService.getLowStockItems(
      validatedStoreId,
      validatedThreshold
    );

    // Also get counts for dashboard
    const counts = await inventoryService.getLowStockCount(validatedStoreId);

    return createSuccessResponse({
      data: items,
      meta: {
        total: items.length,
        lowStockCount: counts.lowStock,
        outOfStockCount: counts.outOfStock,
      },
    });
  }
);

