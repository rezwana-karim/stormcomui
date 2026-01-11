/**
 * POS Shifts API
 * Handles cashier shift management
 */

import { NextRequest } from 'next/server';
import { POSService } from '@/lib/services/pos/pos.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { openShiftSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/pos/shifts - Get current shift for cashier
export const GET = apiHandler(
  { permission: 'pos:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    if (!storeId) {
      return createErrorResponse('storeId is required', 400);
    }

    const posService = POSService.getInstance();
    const shift = await posService.getCurrentShift(
      user.organizationId,
      storeId,
      user.id
    );

    return createSuccessResponse(shift);
  }
);

// POST /api/pos/shifts - Open new cashier shift
export const POST = apiHandler(
  { permission: 'pos:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    try {
      const body = await request.json();
      const validatedData = openShiftSchema.parse({
        ...body,
        organizationId: user.organizationId,
        cashierId: user.id,
      });

      const posService = POSService.getInstance();
      const shift = await posService.openShift(validatedData);

      return createSuccessResponse(shift, 201);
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
