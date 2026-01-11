/**
 * PO Approval Endpoint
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

// POST /api/erp/procurement/purchase-orders/[id]/approve
export const POST = apiHandler(
  { permission: 'inventory:approve' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('PO ID is required', 400);
    }

    try {
      const poService = PurchaseOrderService.getInstance();
      const po = await poService.approvePurchaseOrder(
        params.id,
        user.organizationId,
        user.id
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
