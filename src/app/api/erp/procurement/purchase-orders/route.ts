/**
 * ERP Purchase Orders API
 * Handles PO creation, approval, and lifecycle management
 */

import { NextRequest } from 'next/server';
import { PurchaseOrderService } from '@/lib/services/erp/purchase-order.service';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { createPurchaseOrderSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/procurement/purchase-orders - List purchase orders
export const GET = apiHandler(
  { permission: 'inventory:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);

    const statusParam = searchParams.get('status');
    const filters = {
      status: statusParam ? (statusParam as 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PARTIAL' | 'CLOSED' | 'CANCELLED') : undefined,
      supplierId: searchParams.get('supplierId') || undefined,
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
    };

    const poService = PurchaseOrderService.getInstance();
    const result = await poService.listPurchaseOrders({
      organizationId: user.organizationId,
      ...filters,
      page,
      limit: perPage,
    });

    return createSuccessResponse(result);
  }
);

// POST /api/erp/procurement/purchase-orders - Create PO
export const POST = apiHandler(
  { permission: 'inventory:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    try {
      const body = await request.json();
      const validatedData = createPurchaseOrderSchema.parse({
        ...body,
        organizationId: user.organizationId,
      });

      const poService = PurchaseOrderService.getInstance();
      const po = await poService.createPurchaseOrder(validatedData, user.id);

      return createSuccessResponse(po, 201);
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
