/**
 * Single Warehouse API Routes
 * Handles individual warehouse operations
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

const updateWarehouseSchema = z.object({
  code: z.string().min(1).max(50).optional(),
  name: z.string().min(1).max(255).optional(),
  address: z.string().optional(),
  isActive: z.boolean().optional(),
});

// GET /api/erp/master-data/warehouses/[id]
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
      const warehouse = await prisma.erpWarehouse.findFirst({
        where: {
          id,
          organizationId: user.organizationId,
        },
        include: {
          locations: {
            orderBy: { code: 'asc' },
          },
          _count: {
            select: { locations: true },
          },
        },
      });

      if (!warehouse) {
        return createErrorResponse('Warehouse not found', 404);
      }

      return createSuccessResponse(warehouse);
    } catch (error) {
      console.error('Error fetching warehouse:', error);
      return createErrorResponse('Failed to fetch warehouse', 500);
    }
  }
);

// PUT /api/erp/master-data/warehouses/[id]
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
      const validatedData = updateWarehouseSchema.parse(body);

      const existing = await prisma.erpWarehouse.findFirst({
        where: {
          id,
          organizationId: user.organizationId,
        },
      });

      if (!existing) {
        return createErrorResponse('Warehouse not found', 404);
      }

      // Check for duplicate code if being updated
      if (validatedData.code && validatedData.code !== existing.code) {
        const duplicate = await prisma.erpWarehouse.findFirst({
          where: {
            organizationId: user.organizationId,
            code: validatedData.code,
            id: { not: id },
          },
        });

        if (duplicate) {
          return createErrorResponse(`Warehouse with code '${validatedData.code}' already exists`, 409);
        }
      }

      const warehouse = await prisma.erpWarehouse.update({
        where: { id },
        data: validatedData,
      });

      return createSuccessResponse(warehouse);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }

      console.error('Error updating warehouse:', error);
      return createErrorResponse('Failed to update warehouse', 500);
    }
  }
);

// DELETE /api/erp/master-data/warehouses/[id]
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
      const existing = await prisma.erpWarehouse.findFirst({
        where: {
          id,
          organizationId: user.organizationId,
        },
      });

      if (!existing) {
        return createErrorResponse('Warehouse not found', 404);
      }

      // Soft delete by marking inactive
      await prisma.erpWarehouse.update({
        where: { id },
        data: { isActive: false },
      });

      return createSuccessResponse({ message: 'Warehouse deleted successfully' });
    } catch (error) {
      console.error('Error deleting warehouse:', error);
      return createErrorResponse('Failed to delete warehouse', 500);
    }
  }
);
