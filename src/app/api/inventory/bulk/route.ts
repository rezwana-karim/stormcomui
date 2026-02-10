// src/app/api/inventory/bulk/route.ts
// Bulk Inventory Adjustment API Endpoint
// Supports CSV import for up to 1000 products

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { 
  InventoryService, 
  InventoryAdjustmentReason,
  BulkAdjustmentItem 
} from '@/lib/services/inventory.service';
import { z } from 'zod';
import { apiHandler } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

const bulkAdjustmentItemSchema = z.object({
  productId: cuidSchema.optional(),
  sku: z.string().optional(),
  variantSku: z.string().optional(),
  quantity: z.number().int().nonnegative(),
  type: z.enum(['ADD', 'REMOVE', 'SET']),
  reason: z.nativeEnum(InventoryAdjustmentReason),
  note: z.string().optional(),
}).refine(
  (data) => data.productId || data.sku,
  { message: 'Either productId or sku is required' }
);

const bulkAdjustSchema = z.object({
  storeId: cuidSchema,
  items: z.array(bulkAdjustmentItemSchema).min(1).max(1000),
});

/**
 * POST /api/inventory/bulk - Bulk adjust inventory levels
 * Supports up to 1000 items per request
 * 
 * Request body:
 * {
 *   "storeId": "store-id",
 *   "items": [
 *     {
 *       "productId": "product-id", // or "sku": "SKU-001"
 *       "quantity": 100,
 *       "type": "SET", // or "ADD" or "REMOVE"
 *       "reason": "restock",
 *       "note": "Monthly restock"
 *     }
 *   ]
 * }
 */
export const POST = apiHandler(
  { permission: 'inventory:update' },
  async (request: NextRequest) => {
    const session = await getServerSession(authOptions);
    const body = await request.json();
    const { storeId, items } = bulkAdjustSchema.parse(body);

    const inventoryService = InventoryService.getInstance();
    const result = await inventoryService.bulkAdjust(
      storeId,
      items as BulkAdjustmentItem[],
      session!.user!.id
    );

    // Return appropriate status based on results
    const status = result.failed === 0 ? 200 : result.succeeded === 0 ? 400 : 207;

    return NextResponse.json({
      data: result,
      message: `Processed ${result.succeeded} of ${result.total} items successfully`,
    }, { status });
  }
);

