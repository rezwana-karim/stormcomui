/**
 * ERP Accounts Receivable (AR) Invoices API
 * Handles AR invoice listing and creation
 */

import { NextRequest } from 'next/server';
import { ARService } from '@/lib/services/erp/ar.service';
import { prisma } from '@/lib/prisma';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { arInvoiceFiltersSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/ar - List AR invoices with filters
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
      // Parse and validate filters
      const filters = arInvoiceFiltersSchema.parse({
        status: searchParams.get('status') || undefined,
        customerId: searchParams.get('customerId') || undefined,
        startDate: searchParams.get('startDate') || undefined,
        endDate: searchParams.get('endDate') || undefined,
        search: searchParams.get('search') || undefined,
      });

      // Query AR invoices with direct prisma client
      const invoices = await prisma.erpARInvoice.findMany({
        where: {
          organizationId: user.organizationId!,
          ...(filters.status && { status: filters.status }),
          ...(filters.customerId && { customerId: filters.customerId }),
          ...(filters.startDate && {
            invoiceDate: { gte: new Date(filters.startDate) },
          }),
          ...(filters.endDate && {
            invoiceDate: { lte: new Date(filters.endDate) },
          }),
          ...(filters.search && {
            OR: [
              { invoiceNumber: { contains: filters.search, mode: 'insensitive' } },
              { customerName: { contains: filters.search, mode: 'insensitive' } },
            ],
          }),
        },
        include: {
          shipment: {
            select: {
              id: true,
              shipmentNumber: true,
            },
          },
        },
        orderBy: { invoiceDate: 'desc' },
        take: perPage,
        skip: (page - 1) * perPage,
      });

      // Get total count
      const total = await prisma.erpARInvoice.count({
        where: {
          organizationId: user.organizationId!,
          ...(filters.status && { status: filters.status }),
          ...(filters.customerId && { customerId: filters.customerId }),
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
