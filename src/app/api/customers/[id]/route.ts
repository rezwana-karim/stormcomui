/**
 * Customer Detail API Route
 * 
 * Provides endpoints for individual customer operations including
 * retrieving, updating, and deleting customers.
 * 
 * @module app/api/customers/[id]/route
 */

import { NextRequest } from 'next/server';
import { CustomerService } from '@/lib/services/customer.service';
import { z } from 'zod';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * Query schema for GET/DELETE
 */
const QuerySchema = z.object({
  storeId: cuidSchema,
});

/**
 * Update customer schema
 */
const UpdateCustomerSchema = z.object({
  storeId: cuidSchema,
  email: z.string().email().optional(),
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z.string().optional(),
  acceptsMarketing: z.boolean().optional(),
});

/**
 * GET /api/customers/[id]
 * 
 * Get customer by ID
 * 
 * @returns 200 - Customer details
 * @returns 401 - Unauthorized
 * @returns 404 - Customer not found
 * @returns 500 - Internal Server Error
 */
export const GET = apiHandler(
  { permission: 'customers:read' },
  async (request: NextRequest, context: unknown) => {
    const params = await (context as RouteContext).params;
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    const { storeId: validatedStoreId } = QuerySchema.parse({ storeId });

    const customerService = CustomerService.getInstance();
    const customer = await customerService.getById(params.id, validatedStoreId);

    if (!customer) {
      return createErrorResponse('Customer not found', 404);
    }

    return createSuccessResponse({ data: customer });
  }
);

/**
 * PUT /api/customers/[id]
 * 
 * Update customer
 * 
 * @returns 200 - Customer updated successfully
 * @returns 401 - Unauthorized
 * @returns 400 - Bad Request
 * @returns 404 - Customer not found
 * @returns 500 - Internal Server Error
 */
export const PUT = apiHandler(
  { permission: 'customers:update' },
  async (request: NextRequest, context: unknown) => {
    const params = await (context as RouteContext).params;
    const body = await request.json();

    const { storeId, ...updateData } = UpdateCustomerSchema.parse(body);

    const customerService = CustomerService.getInstance();
    const customer = await customerService.update(params.id, storeId, updateData);

    return createSuccessResponse({
      data: customer,
      message: 'Customer updated successfully',
    });
  }
);

/**
 * DELETE /api/customers/[id]
 * 
 * Delete customer (soft delete)
 * 
 * @returns 200 - Customer deleted successfully
 * @returns 401 - Unauthorized
 * @returns 404 - Customer not found
 * @returns 500 - Internal Server Error
 */
export const DELETE = apiHandler(
  { permission: 'customers:delete' },
  async (request: NextRequest, context: unknown) => {
    const params = await (context as RouteContext).params;
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    const { storeId: validatedStoreId } = QuerySchema.parse({ storeId });

    const customerService = CustomerService.getInstance();
    await customerService.delete(params.id, validatedStoreId);

    return createSuccessResponse({ message: 'Customer deleted successfully' });
  }
);
