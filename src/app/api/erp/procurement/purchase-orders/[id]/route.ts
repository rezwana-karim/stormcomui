/**
 * ERP Purchase Orders API - Single PO Operations
 */

import { NextRequest } from 'next/server';
import { PurchaseOrderService } from '@/lib/services/erp/purchase-order.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  RouteContext,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/procurement/purchase-orders/[id]
export const GET = apiHandler(
  { permission: 'inventory:read' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('PO ID is required', 400);
    }

    const poService = PurchaseOrderService.getInstance();
    const po = await poService.getPurchaseOrderById(params.id, user.organizationId);

    if (!po) {
      return createErrorResponse('Purchase Order not found', 404);
    }

    return createSuccessResponse(po);
  }
);

// PUT /api/erp/procurement/purchase-orders/[id] - Update PO (DRAFT only)
export const PUT = apiHandler(
  { permission: 'inventory:update' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('PO ID is required', 400);
    }

    try {
      const body = await request.json();
      const poService = PurchaseOrderService.getInstance();
      const po = await poService.updatePurchaseOrder(
        params.id,
        user.organizationId,
        body
      );

      return createSuccessResponse(po);
    } catch (error) {
      if (error instanceof Error) {
        return createErrorResponse(error.message, 400);
      }
      throw error;
    }
  }
);
