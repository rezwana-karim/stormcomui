/**
 * ERP Sales Orders API
 * Handles SO creation with FEFO allocation
 */

import { NextRequest } from 'next/server';
import { SalesOrderService } from '@/lib/services/erp/sales-order.service';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { createSalesOrderSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/sales/sales-orders - List sales orders
export const GET = apiHandler(
  { permission: 'orders:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);

    const filters = {
      status: searchParams.get('status') as ('DRAFT' | 'CONFIRMED' | 'ALLOCATED' | 'SHIPPED' | 'INVOICED' | 'CLOSED' | 'CANCELLED') | undefined,
      customerId: searchParams.get('customerId') || undefined,
    };

    const soService = SalesOrderService.getInstance();
    const result = await soService.listSalesOrders({
      organizationId: user.organizationId,
      ...filters,
      page,
      perPage,
    });

    return createSuccessResponse(result);
  }
);

// POST /api/erp/sales/sales-orders - Create sales order
export const POST = apiHandler(
  { permission: 'orders:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    try {
      const body = await request.json();
      const validatedData = createSalesOrderSchema.parse({
        ...body,
        organizationId: user.organizationId,
      });

      // Convert date strings to Date objects
      const soData = {
        ...validatedData,
        orderDate: new Date(validatedData.orderDate),
        requestedDate: validatedData.requestedDate ? new Date(validatedData.requestedDate) : undefined,
      };

      const soService = SalesOrderService.getInstance();
      const so = await soService.createSalesOrder(soData);

      return createSuccessResponse(so, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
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
