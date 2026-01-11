/**
 * ERP Items API Routes
 * Handles pharmaceutical item management with validation
 */

import { NextRequest } from 'next/server';
import { ItemService } from '@/lib/services/erp/item.service';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { createItemSchema, itemFiltersSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/items - List items with pagination and filtering
export const GET = apiHandler(
  { permission: 'products:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    
    // Get current user and organization
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    // Parse pagination parameters
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);

    // Parse filter parameters
    const filterParams = {
      search: searchParams.get('search') || undefined,
      status: searchParams.get('status') as 'ACTIVE' | 'INACTIVE' | 'DISCONTINUED' | undefined,
      categoryId: searchParams.get('categoryId') || undefined,
      supplierId: searchParams.get('supplierId') || undefined,
      isControlledSubstance: searchParams.get('isControlledSubstance') === 'true' ? true : undefined,
      storageCondition: searchParams.get('storageCondition') as 'ROOM_TEMP' | 'REFRIGERATED' | 'FROZEN' | 'CONTROLLED' | undefined,
    };

    // Validate filters
    const filters = itemFiltersSchema.parse(filterParams);

    const itemService = ItemService.getInstance();
    const result = await itemService.listItems({
      organizationId: user.organizationId,
      ...filters,
      page,
      limit: perPage,
    });

    return createSuccessResponse(result);
  }
);

// POST /api/erp/items - Create new pharmaceutical item
export const POST = apiHandler(
  { permission: 'products:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      const body = await request.json();

      // Validate input with Zod
      const validatedData = createItemSchema.parse({
        ...body,
        organizationId: user.organizationId, // Force current organization
      });

      const itemService = ItemService.getInstance();
      const item = await itemService.createItem(validatedData);

      return createSuccessResponse(item, 201);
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

      throw error; // Let apiHandler catch and log
    }
  }
);
