/**
 * Close Shift Endpoint
 */

import { NextRequest } from 'next/server';
import { POSService } from '@/lib/services/pos/pos.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  RouteContext,
} from '@/lib/api-middleware';
import { closeShiftSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// POST /api/pos/shifts/[id]/close
export const POST = apiHandler<{ id: string }>(
  { permission: 'pos:update' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Shift ID is required', 400);
    }

    try {
      const body = await request.json();
      const { closingCash, notes } = closeShiftSchema.parse(body);

      const posService = POSService.getInstance();
      const result = await posService.closeShift({ shiftId: params.id, closingCash, notes });

      return createSuccessResponse({
        message: 'Shift closed successfully',
        ...result,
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
