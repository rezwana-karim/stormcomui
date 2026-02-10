// src/app/api/attributes/route.ts
// Attributes API - List and create product attributes

import { NextRequest } from 'next/server';
import { AttributeService } from '@/lib/services/attribute.service';
import { z } from 'zod';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

// Validation schemas
const listAttributesSchema = z.object({
  storeId: cuidSchema,
  search: z.string().optional(),
  sortBy: z.enum(['name', 'createdAt', 'updatedAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().min(1).optional(),
  perPage: z.coerce.number().min(1).max(100).optional(),
});

const createAttributeSchema = z.object({
  name: z.string().min(1).max(100),
  storeId: cuidSchema,
  values: z.array(z.string().min(1).max(50)).optional(),
});

// GET /api/attributes - List attributes
export const GET = apiHandler(
  { permission: 'attributes:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const params = {
      storeId: searchParams.get('storeId') || undefined,
      search: searchParams.get('search') || undefined,
      sortBy: searchParams.get('sortBy') || undefined,
      sortOrder: searchParams.get('sortOrder') || undefined,
      page: searchParams.get('page') || undefined,
      perPage: searchParams.get('perPage') || undefined,
    };

    // Validate params
    const validatedParams = listAttributesSchema.parse(params);

    const attributeService = AttributeService.getInstance();
    const result = await attributeService.listAttributes(validatedParams);

    return createSuccessResponse(result);
  }
);

// POST /api/attributes - Create attribute
export const POST = apiHandler(
  { permission: 'attributes:create' },
  async (request: NextRequest) => {
    const body = await request.json();
    const validatedData = createAttributeSchema.parse(body);

    try {
      const attributeService = AttributeService.getInstance();
      const attribute = await attributeService.createAttribute(validatedData);

      return createSuccessResponse(
        {
          data: attribute,
          message: 'Attribute created successfully',
        },
        201
      );
    } catch (error) {
      if (error instanceof Error && error.message.includes('already exists')) {
        return createErrorResponse(error.message, 409);
      }
      throw error; // Let apiHandler handle other errors
    }
  }
);

