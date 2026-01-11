/**
 * Single Location API Routes
 * Handles individual location operations
 */

import { NextRequest } from 'next/server';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  type RouteContext,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const updateLocationSchema = z.object({
  code: z.string().min(1).max(50).optional(),
  zone: z.string().max(50).optional(),
  aisle: z.string().max(50).optional(),
  bin: z.string().max(50).optional(),
  storageCondition: z.string().max(100).optional(),
  isRestricted: z.boolean().optional(),
  capacity: z.coerce.number().int().min(0).optional(),
});

// GET /api/erp/master-data/locations/[id]
export const GET = apiHandler(
  { permission: 'products:read' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const params = await extractParams(context);
    const id = params?.id || '';

    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      const location = await prisma.erpLocation.findFirst({
        where: {
          id,
          warehouse: {
            organizationId: user.organizationId,
          },
        },
        include: {
          warehouse: {
            select: {
              id: true,
              code: true,
              name: true,
              organizationId: true,
            },
          },
          _count: {
            select: { stockBalances: true },
          },
        },
      });

      if (!location) {
        return createErrorResponse('Location not found', 404);
      }

      return createSuccessResponse(location);
    } catch (error) {
      console.error('Error fetching location:', error);
      return createErrorResponse('Failed to fetch location', 500);
    }
  }
);

// PUT /api/erp/master-data/locations/[id]
export const PUT = apiHandler(
  { permission: 'products:update' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const params = await extractParams(context);
    const id = params?.id || '';

    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      const body = await request.json();
      const validatedData = updateLocationSchema.parse(body);

      const existing = await prisma.erpLocation.findFirst({
        where: {
          id,
          warehouse: {
            organizationId: user.organizationId,
          },
        },
        include: {
          warehouse: true,
        },
      });

      if (!existing) {
        return createErrorResponse('Location not found', 404);
      }

      // Check for duplicate code if being updated
      if (validatedData.code && validatedData.code !== existing.code) {
        const duplicate = await prisma.erpLocation.findFirst({
          where: {
            warehouseId: existing.warehouseId,
            code: validatedData.code,
            id: { not: id },
          },
        });

        if (duplicate) {
          return createErrorResponse(`Location with code '${validatedData.code}' already exists in this warehouse`, 409);
        }
      }

      const location = await prisma.erpLocation.update({
        where: { id },
        data: validatedData,
        include: {
          warehouse: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
        },
      });

      return createSuccessResponse(location);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }

      console.error('Error updating location:', error);
      return createErrorResponse('Failed to update location', 500);
    }
  }
);

// DELETE /api/erp/master-data/locations/[id]
export const DELETE = apiHandler(
  { permission: 'products:delete' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const params = await extractParams(context);
    const id = params?.id || '';

    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      const existing = await prisma.erpLocation.findFirst({
        where: {
          id,
          warehouse: {
            organizationId: user.organizationId,
          },
        },
      });

      if (!existing) {
        return createErrorResponse('Location not found', 404);
      }

      // Check if location has stock before deleting
      const stockCount = await prisma.erpStockBalance.count({
        where: {
          locationId: id,
          quantity: { gt: 0 },
        },
      });

      if (stockCount > 0) {
        return createErrorResponse('Cannot delete location with existing stock', 400);
      }

      // Hard delete (locations can be removed if no stock)
      await prisma.erpLocation.delete({
        where: { id },
      });

      return createSuccessResponse({ message: 'Location deleted successfully' });
    } catch (error) {
      console.error('Error deleting location:', error);
      return createErrorResponse('Failed to delete location', 500);
    }
  }
);
