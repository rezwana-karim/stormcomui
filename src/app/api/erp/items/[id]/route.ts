/**
 * ERP Items API - Single Item Operations
 * Handles GET, PUT, DELETE for individual items
 */

import { NextRequest } from 'next/server';
import { ItemService } from '@/lib/services/erp/item.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  RouteContext,
} from '@/lib/api-middleware';
import { updateItemSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/items/[id] - Get item details
export const GET = apiHandler(
  { permission: 'products:read' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Item ID is required', 400);
    }

    const itemService = ItemService.getInstance();
    const item = await itemService.getItemById(params.id, user.organizationId);

    if (!item) {
      return createErrorResponse('Item not found', 404);
    }

    return createSuccessResponse(item);
  }
);

// PUT /api/erp/items/[id] - Update item
export const PUT = apiHandler(
  { permission: 'products:update' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Item ID is required', 400);
    }

    try {
      const body = await request.json();

      // Validate input
      const validatedData = updateItemSchema.parse(body);

      const itemService = ItemService.getInstance();
      const item = await itemService.updateItem(
        params.id,
        user.organizationId,
        validatedData
      );

      if (!item) {
        return createErrorResponse('Item not found', 404);
      }

      return createSuccessResponse(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.errors.map((e) => e.message).join(', ')}`,
          400
        );
      }

      if (error instanceof Error) {
        return createErrorResponse(error.message, 400);
      }

      throw error;
    }
  }
);

// DELETE /api/erp/items/[id] - Soft delete (set status to DISCONTINUED)
export const DELETE = apiHandler(
  { permission: 'products:delete' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Item ID is required', 400);
    }

    const itemService = ItemService.getInstance();
    const item = await itemService.discontinueItem(params.id, user.organizationId);

    if (!item) {
      return createErrorResponse('Item not found', 404);
    }

    return createSuccessResponse({ message: 'Item discontinued successfully', item });
  }
);
