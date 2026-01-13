/**
 * ERP Accounts Payable (AP) Invoices API
 */

import { NextRequest } from 'next/server';
import { APService } from '@/lib/services/erp/ap.service';
import { prisma } from '@/lib/prisma';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { apInvoiceFiltersSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/ap - List AP invoices
export const GET = apiHandler(
  { permission: 'accounting:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);

    try {
      const filters = apInvoiceFiltersSchema.parse({
        status: searchParams.get('status') || undefined,
        supplierId: searchParams.get('supplierId') || undefined,
        startDate: searchParams.get('startDate') || undefined,
        endDate: searchParams.get('endDate') || undefined,
        search: searchParams.get('search') || undefined,
      });

      const apService = APService.getInstance();
      
      // Query AP invoices with direct prisma client
      const invoices = await prisma.erpAPInvoice.findMany({
        where: {
          organizationId: user.organizationId!,
          ...(filters.status && { status: filters.status }),
          ...(filters.supplierId && { supplierId: filters.supplierId }),
          ...(filters.startDate && {
            invoiceDate: { gte: new Date(filters.startDate) },
          }),
          ...(filters.endDate && {
            invoiceDate: { lte: new Date(filters.endDate) },
          }),
          ...(filters.search && {
            OR: [
              { invoiceNumber: { contains: filters.search, mode: 'insensitive' } },
              { supplier: { name: { contains: filters.search, mode: 'insensitive' } } },
            ],
          }),
        },
        include: {
          supplier: {
            select: {
              id: true,
              name: true,
            },
          },
          grn: {
            select: {
              id: true,
              grnNumber: true,
            },
          },
        },
        orderBy: { invoiceDate: 'desc' },
        take: perPage,
        skip: (page - 1) * perPage,
      });

      // Get total count
      const total = await prisma.erpAPInvoice.count({
        where: {
          organizationId: user.organizationId!,
          ...(filters.status && { status: filters.status }),
          ...(filters.supplierId && { supplierId: filters.supplierId }),
          ...(filters.startDate && {
            invoiceDate: { gte: new Date(filters.startDate) },
          }),
          ...(filters.endDate && {
            invoiceDate: { lte: new Date(filters.endDate) },
          }),
        },
      });

      return createSuccessResponse({
        data: invoices,
        meta: {
          total,
          page,
          limit: perPage,
          totalPages: Math.ceil(total / perPage),
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  }
);
