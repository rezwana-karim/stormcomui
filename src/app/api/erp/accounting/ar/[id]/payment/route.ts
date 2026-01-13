/**
 * ERP AR Payment Recording API
 */

import { NextRequest } from 'next/server';
import { ARService } from '@/lib/services/erp/ar.service';
import { prisma } from '@/lib/prisma';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  RouteContext,
} from '@/lib/api-middleware';
import { recordArPaymentSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// POST /api/erp/accounting/ar/[id]/payment - Record payment against AR invoice
export const POST = apiHandler<{ id: string }>(
  { permission: 'accounting:create' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Invoice ID is required', 400);
    }

    try {
      const body = await request.json();
      const validatedData = recordArPaymentSchema.parse(body);

      const arService = ARService.getInstance();
      
      // Get invoice first to verify
      const invoice = await prisma.erpARInvoice.findUnique({
        where: { id: params.id },
      });

      if (!invoice) {
        return createErrorResponse('Invoice not found', 404);
      }

      if (invoice.organizationId !== user.organizationId) {
        return createErrorResponse('Access denied', 403);
      }

      if (invoice.status === 'PAID') {
        return createErrorResponse('Invoice is already fully paid', 400);
      }

      // Record payment using service method (invoiceId, amount)
      const payment = await arService.recordPayment(params.id, validatedData.amount);

      return createSuccessResponse(payment, 201);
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
