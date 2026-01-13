/**
 * ERP AP Invoice Detail API
 */

import { NextRequest } from 'next/server';
import { APService } from '@/lib/services/erp/ap.service';
import { prisma } from '@/lib/prisma';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  RouteContext,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/ap/[id] - Get AP invoice detail
export const GET = apiHandler<{ id: string }>(
  { permission: 'accounting:read' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Invoice ID is required', 400);
    }

const invoice = await prisma.erpAPInvoice.findUnique({
      where: { id: params.id },
      include: {
        supplier: true,
        grn: {
          include: {
            lines: {
              include: {
                item: true,
                lot: true,
              },
            },
          },
        },
        payments: {
          include: {
            bankAccount: true,
          },
          orderBy: { paymentDate: 'desc' },
        },
      },
    });

    if (!invoice) {
      return createErrorResponse('Invoice not found', 404);
    }

    if (invoice.organizationId !== user.organizationId) {
      return createErrorResponse('Access denied', 403);
    }

    return createSuccessResponse(invoice);
  }
);
