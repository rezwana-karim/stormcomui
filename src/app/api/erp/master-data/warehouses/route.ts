/**
 * Warehouses API Routes
 * Handles warehouse master data management
 */

import { NextRequest } from 'next/server';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';

// Validation schema for warehouse creation
const createWarehouseSchema = z.object({
  code: z.string().min(1, 'Code is required').max(50),
  name: z.string().min(1, 'Name is required').max(255),
  address: z.string().optional(),
  isActive: z.boolean().default(true),
});

// GET /api/erp/master-data/warehouses - List warehouses
export const GET = apiHandler(
  { permission: 'products:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    // Parse pagination parameters
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);
    
    // Parse filters
    const search = searchParams.get('search') || undefined;
    const isActive = searchParams.get('isActive');

    // Build where clause
    const where: Prisma.ErpWarehouseWhereInput = {
      organizationId: user.organizationId,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (isActive !== null) {
      where.isActive = isActive === 'true';
    }

    try {
      const [total, warehouses] = await Promise.all([
        prisma.erpWarehouse.count({ where }),
        prisma.erpWarehouse.findMany({
          where,
          skip: (page - 1) * perPage,
          take: perPage,
          orderBy: { name: 'asc' },
          include: {
            _count: {
              select: { locations: true },
            },
          },
        }),
      ]);

      return createSuccessResponse({
        data: warehouses,
        pagination: {
          page,
          perPage,
          total,
          totalPages: Math.ceil(total / perPage),
        },
      });
    } catch (error) {
      console.error('Error fetching warehouses:', error);
      return createErrorResponse('Failed to fetch warehouses', 500);
    }
  }
);

// POST /api/erp/master-data/warehouses - Create warehouse
export const POST = apiHandler(
  { permission: 'products:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      const body = await request.json();
      const validatedData = createWarehouseSchema.parse(body);

      // Check for duplicate code
      const existing = await prisma.erpWarehouse.findFirst({
        where: {
          organizationId: user.organizationId,
          code: validatedData.code,
        },
      });

      if (existing) {
        return createErrorResponse(`Warehouse with code '${validatedData.code}' already exists`, 409);
      }

      const warehouse = await prisma.erpWarehouse.create({
        data: {
          organizationId: user.organizationId,
          code: validatedData.code,
          name: validatedData.name,
          address: validatedData.address,
          isActive: validatedData.isActive,
        },
      });

      return createSuccessResponse(warehouse, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }

      console.error('Error creating warehouse:', error);
      return createErrorResponse('Failed to create warehouse', 500);
    }
  }
);
