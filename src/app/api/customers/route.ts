/**
 * Customers API Route
 * 
 * Provides endpoints for customer management including
 * listing, creating, and searching customers.
 * 
 * @module app/api/customers/route
 */

import { NextRequest } from 'next/server';
import { CustomerService } from '@/lib/services/customer.service';
import { z } from 'zod';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { cuidSchema, emailSchema } from '@/lib/validation-utils';

export const dynamic = 'force-dynamic';

/**
 * Query parameters schema
 */
const QuerySchema = z.object({
  storeId: cuidSchema,
  search: z.string().optional(),
  acceptsMarketing: z.enum(['true', 'false']).transform(v => v === 'true').optional(),
  minTotalSpent: z.string().regex(/^\d+(\.\d+)?$/).transform(Number).optional(),
  maxTotalSpent: z.string().regex(/^\d+(\.\d+)?$/).transform(Number).optional(),
  minTotalOrders: z.string().regex(/^\d+$/).transform(Number).optional(),
  hasOrders: z.enum(['true', 'false']).transform(v => v === 'true').optional(),
  page: z.string().regex(/^\d+$/).transform(Number).optional(),
  perPage: z.string().regex(/^\d+$/).transform(Number).optional(),
  sortBy: z.enum(['createdAt', 'totalSpent', 'totalOrders', 'lastOrderAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

/**
 * Create customer schema
 */
const CreateCustomerSchema = z.object({
  storeId: cuidSchema,
  userId: cuidSchema.optional(),
  email: emailSchema,
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  acceptsMarketing: z.boolean().optional(),
});

/**
 * GET /api/customers
 * 
 * List customers with optional filtering and pagination
 * 
 * @returns 200 - Paginated customers list
 * @returns 401 - Unauthorized
 * @returns 400 - Bad Request
 * @returns 500 - Internal Server Error
 */
export const GET = apiHandler(
  { permission: 'customers:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const queryParams = Object.fromEntries(searchParams.entries());

    const validationResult = QuerySchema.safeParse(queryParams);
    if (!validationResult.success) {
      return createErrorResponse('Invalid query parameters', 400);
    }

    const filters = validationResult.data;

    const customerService = CustomerService.getInstance();
    const result = await customerService.list(filters);

    return createSuccessResponse({
      data: result.customers,
      meta: {
        total: result.total,
        page: result.page,
        perPage: result.perPage,
        totalPages: result.totalPages,
      },
    });
  }
);

/**
 * POST /api/customers
 * 
 * Create a new customer
 * 
 * @returns 201 - Customer created successfully
 * @returns 401 - Unauthorized
 * @returns 400 - Bad Request
 * @returns 500 - Internal Server Error
 */
export const POST = apiHandler(
  { permission: 'customers:create' },
  async (request: NextRequest) => {
    const body = await request.json();

    const validationResult = CreateCustomerSchema.safeParse(body);
    if (!validationResult.success) {
      return createErrorResponse('Invalid request data', 400);
    }

    const data = validationResult.data;

    try {
      const customerService = CustomerService.getInstance();
      const customer = await customerService.create(data);

      return createSuccessResponse(
        {
          data: customer,
          message: 'Customer created successfully',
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

