/**
 * Locations API Routes
 * Handles warehouse location management (nested under warehouses)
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

// Validation schema for location creation
const createLocationSchema = z.object({
  warehouseId: z.string().cuid('Invalid warehouse ID'),
  code: z.string().min(1, 'Code is required').max(50),
  zone: z.string().max(50).optional(),
  aisle: z.string().max(50).optional(),
  bin: z.string().max(50).optional(),
  storageCondition: z.string().max(100).optional(),
  isRestricted: z.boolean().default(false),
  capacity: z.coerce.number().int().min(0).optional(),
});

// GET /api/erp/master-data/locations - List locations with warehouse filter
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
    const warehouseId = searchParams.get('warehouseId') || undefined;
    const search = searchParams.get('search') || undefined;
    const zone = searchParams.get('zone') || undefined;

    // Build where clause
    const where: Prisma.ErpLocationWhereInput = {
      warehouse: {
        organizationId: user.organizationId, // Multi-tenancy via warehouse
      },
    };

    if (warehouseId) {
      where.warehouseId = warehouseId;
    }

    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { zone: { contains: search, mode: 'insensitive' } },
        { aisle: { contains: search, mode: 'insensitive' } },
        { bin: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (zone) {
      where.zone = zone;
    }

    try {
      const [total, locations] = await Promise.all([
        prisma.erpLocation.count({ where }),
        prisma.erpLocation.findMany({
          where,
          skip: (page - 1) * perPage,
          take: perPage,
          orderBy: [
            { warehouse: { name: 'asc' } },
            { zone: 'asc' },
            { aisle: 'asc' },
            { bin: 'asc' },
          ],
          include: {
            warehouse: {
              select: {
                id: true,
                code: true,
                name: true,
              },
            },
            _count: {
              select: { stockBalances: true },
            },
          },
        }),
      ]);

      return createSuccessResponse({
        data: locations,
        pagination: {
          page,
          perPage,
          total,
          totalPages: Math.ceil(total / perPage),
        },
      });
    } catch (error) {
      console.error('Error fetching locations:', error);
      return createErrorResponse('Failed to fetch locations', 500);
    }
  }
);

// POST /api/erp/master-data/locations - Create location
export const POST = apiHandler(
  { permission: 'products:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      const body = await request.json();
      const validatedData = createLocationSchema.parse(body);

      // Verify warehouse belongs to organization
      const warehouse = await prisma.erpWarehouse.findFirst({
        where: {
          id: validatedData.warehouseId,
          organizationId: user.organizationId,
        },
      });

      if (!warehouse) {
        return createErrorResponse('Warehouse not found or access denied', 404);
      }

      // Check for duplicate code within warehouse
      const existing = await prisma.erpLocation.findFirst({
        where: {
          warehouseId: validatedData.warehouseId,
          code: validatedData.code,
        },
      });

      if (existing) {
        return createErrorResponse(`Location with code '${validatedData.code}' already exists in this warehouse`, 409);
      }

      const location = await prisma.erpLocation.create({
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

      return createSuccessResponse(location, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }

      console.error('Error creating location:', error);
      return createErrorResponse('Failed to create location', 500);
    }
  }
);
