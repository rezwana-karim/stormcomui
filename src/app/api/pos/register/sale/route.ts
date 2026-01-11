/**
 * POS Register Sale API
 * Processes POS transactions
 */

import { NextRequest } from 'next/server';
import { POSService } from '@/lib/services/pos/pos.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { processSaleSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// POST /api/pos/register/sale - Process a sale transaction
export const POST = apiHandler(
  { permission: 'pos:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    try {
      const body = await request.json();
      const validatedData = processSaleSchema.parse({
        ...body,
        organizationId: user.organizationId,
      });

      const posService = POSService.getInstance();
      const transaction = await posService.processSale(validatedData);

      return createSuccessResponse({
        message: 'Sale processed successfully',
        transaction,
      }, 201);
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
