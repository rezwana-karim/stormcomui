// src/app/api/inventory/history/route.ts
// Inventory History API Endpoint

import { NextRequest } from 'next/server';
import { InventoryService, InventoryAdjustmentReason } from '@/lib/services/inventory.service';
import { z } from 'zod';
import {
  apiHandler,
  createSuccessResponse,
  createErrorResponse,
} from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

const QuerySchema = z.object({
  storeId: cuidSchema,
  productId: cuidSchema,
  page: z.number().int().positive().optional().default(1),
  perPage: z.number().int().positive().max(100).optional().default(20),
  reason: z.nativeEnum(InventoryAdjustmentReason).optional(),
});

/**
 * GET /api/inventory/history - Get inventory change history for a product
 * 
 * Query parameters:
 * - storeId (required): Store ID
 * - productId (required): Product ID
 * - page (optional): Page number (default: 1)
 * - perPage (optional): Items per page (default: 20, max: 100)
 * - reason (optional): Filter by adjustment reason
 */
export const GET = apiHandler(
  { permission: 'inventory:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    const productId = searchParams.get('productId');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const perPage = Math.min(parseInt(searchParams.get('perPage') || '20', 10), 100);
    const reason = searchParams.get('reason') as InventoryAdjustmentReason | null;

    const validated = QuerySchema.parse({
      storeId,
      productId,
      page,
      perPage,
      reason: reason || undefined,
    });

    const inventoryService = InventoryService.getInstance();
    const { logs, total } = await inventoryService.getInventoryHistory(
      validated.storeId,
      validated.productId,
      { page: validated.page, perPage: validated.perPage, reason: validated.reason }
    );

    const totalPages = Math.ceil(total / validated.perPage);

    return createSuccessResponse({
      data: logs,
      meta: {
        page: validated.page,
        perPage: validated.perPage,
        total,
        totalPages,
      },
    });
  }
);
