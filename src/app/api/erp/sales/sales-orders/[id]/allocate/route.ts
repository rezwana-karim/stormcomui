/**
 * Sales Order FEFO Allocation Endpoint
 */

import { NextRequest } from 'next/server';
import { SalesOrderService } from '@/lib/services/erp/sales-order.service';
import { z } from 'zod';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  RouteContext,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// POST /api/erp/sales/sales-orders/[id]/allocate
export const POST = apiHandler<{ id: string }>(
  { permission: 'orders:update' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Sales Order ID is required', 400);
    }

    try {
      const body = await request.json();
      
      // Validate with Zod schema
      const { warehouseId } = z.object({
        warehouseId: z.string().cuid(),
      }).parse(body);

      const soService = SalesOrderService.getInstance();
      const result = await soService.allocateStock(
        params.id,
        warehouseId,
        user.id
      );

      return createSuccessResponse({
        message: 'Stock allocated successfully',
        allocations: result,
      });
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
