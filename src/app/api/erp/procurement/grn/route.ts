/**
 * ERP GRN (Goods Receipt Note) API
 * Handles goods receipt with lot capture
 */

import { NextRequest } from 'next/server';
import { GRNService } from '@/lib/services/erp/grn.service';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { createGRNSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/procurement/grn - List GRNs
export const GET = apiHandler(
  { permission: 'inventory:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);

    const filters = {
      status: searchParams.get('status') as ('DRAFT' | 'POSTED') | undefined,
      warehouseId: searchParams.get('warehouseId') || undefined,
      purchaseOrderId: searchParams.get('purchaseOrderId') || undefined,
    };

    const grnService = GRNService.getInstance();
    const result = await grnService.listGRNs({
      organizationId: user.organizationId,
      ...filters,
      page,
      perPage,
    });

    return createSuccessResponse(result);
  }
);

// POST /api/erp/procurement/grn - Create GRN
export const POST = apiHandler(
  { permission: 'inventory:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    try {
      const body = await request.json();
      const validatedData = createGRNSchema.parse({
        ...body,
        organizationId: user.organizationId,
      });

      // Convert date strings to Date objects
      const grnData = {
        ...validatedData,
        receiveDate: new Date(validatedData.receiveDate),
        userId: user.id,
        lines: validatedData.lines.map(line => ({
          ...line,
          expiryDate: new Date(line.expiryDate),
          manufactureDate: line.manufactureDate ? new Date(line.manufactureDate) : undefined,
        })),
      };

      const grnService = GRNService.getInstance();
      const grn = await grnService.createGRN(grnData);

      return createSuccessResponse(grn, 201);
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
