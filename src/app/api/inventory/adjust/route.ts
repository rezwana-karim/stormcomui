// src/app/api/inventory/adjust/route.ts
// Inventory Adjustment API Endpoint

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { InventoryService, InventoryAdjustmentReason } from '@/lib/services/inventory.service';
import { z } from 'zod';
import {
  apiHandler,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

const adjustStockSchema = z.object({
  storeId: cuidSchema,
  productId: cuidSchema,
  variantId: cuidSchema.optional(),
  quantity: z.number().int().nonnegative(),
  type: z.enum(['ADD', 'REMOVE', 'SET']),
  reason: z.nativeEnum(InventoryAdjustmentReason),
  note: z.string().optional(),
  orderId: cuidSchema.optional(),
});

// POST /api/inventory/adjust - Adjust product stock levels
export const POST = apiHandler(
  { permission: 'inventory:update' },
  async (request: NextRequest) => {
    const session = await getServerSession(authOptions);
    const body = await request.json();
    const { storeId, ...adjustment } = adjustStockSchema.parse(body);

    const inventoryService = InventoryService.getInstance();
    const updatedItem = await inventoryService.adjustStock(storeId, {
      ...adjustment,
      userId: session!.user!.id,
    });

    return createSuccessResponse({
      data: updatedItem,
      message: 'Stock adjusted successfully',
    });
  }
);

