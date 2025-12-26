// src/app/api/stores/[id]/route.ts
// Store detail API endpoints

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { StoreService, UpdateStoreSchema } from '@/lib/services/store.service';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const getStoreQuerySchema = z.object({
  storeId: cuidSchema,
});

// GET /api/stores/[id] - Get store by ID
export const GET = apiHandler(
  { permission: 'stores:read' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = getStoreQuerySchema.parse({ storeId: params.id });
    
    const storeService = StoreService.getInstance();
    const store = await storeService.getById(storeId);

    return createSuccessResponse({ data: store });
  }
);

// PUT /api/stores/[id] - Update store
export const PUT = apiHandler(
  { permission: 'stores:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = getStoreQuerySchema.parse({ storeId: params.id });
    
    const body = await request.json();
    const validatedData = UpdateStoreSchema.parse(body);

    const storeService = StoreService.getInstance();
    const store = await storeService.update(storeId, validatedData);

    return createSuccessResponse({
      data: store,
      message: 'Store updated successfully',
    });
  }
);

// DELETE /api/stores/[id] - Delete store (soft delete)
export const DELETE = apiHandler(
  { permission: 'stores:delete' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = getStoreQuerySchema.parse({ storeId: params.id });
    
    const storeService = StoreService.getInstance();
    await storeService.delete(storeId);

    return createSuccessResponse({
      message: 'Store deleted successfully',
    });
  }
);
