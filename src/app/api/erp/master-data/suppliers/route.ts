/**
 * Suppliers API Routes
 * Handles supplier master data management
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

// Validation schema for supplier creation
const createSupplierSchema = z.object({
  code: z.string().min(1, 'Code is required').max(50),
  name: z.string().min(1, 'Name is required').max(255),
  contactPerson: z.string().max(255).optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  address: z.string().optional(),
  paymentTermsDays: z.coerce.number().int().min(0).default(30),
  leadTimeDays: z.coerce.number().int().min(0).default(7),
  taxId: z.string().max(100).optional(),
  approvalStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).default('PENDING'),
});

// GET /api/erp/master-data/suppliers - List suppliers with pagination
export const GET = apiHandler(
  { permission: 'products:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    
    // Get current user and organization
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    // Parse pagination parameters
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);
    
    // Parse filters
    const search = searchParams.get('search') || undefined;
    const approvalStatus = searchParams.get('approvalStatus') || undefined;
    const isActive = searchParams.get('isActive');

    // Build where clause with multi-tenancy
    const where: Prisma.ErpSupplierWhereInput = {
      organizationId: user.organizationId,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (approvalStatus) {
      where.approvalStatus = approvalStatus as 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
    }

    if (isActive !== null) {
      where.isActive = isActive === 'true';
    }

    try {
      // Get total count and paginated data
      const [total, suppliers] = await Promise.all([
        prisma.erpSupplier.count({ where }),
        prisma.erpSupplier.findMany({
          where,
          skip: (page - 1) * perPage,
          take: perPage,
          orderBy: { name: 'asc' },
          select: {
            id: true,
            code: true,
            name: true,
            approvalStatus: true,
            isActive: true,
            leadTimeDays: true,
            paymentTermsDays: true,
            taxId: true,
            contactInfo: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
      ]);

      // Parse contactInfo JSON for each supplier
      const suppliersWithParsedContact = suppliers.map(supplier => ({
        ...supplier,
        contactInfo: supplier.contactInfo ? JSON.parse(supplier.contactInfo) : null,
      }));

      return createSuccessResponse({
        data: suppliersWithParsedContact,
        pagination: {
          page,
          perPage,
          total,
          totalPages: Math.ceil(total / perPage),
        },
      });
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      return createErrorResponse('Failed to fetch suppliers', 500);
    }
  }
);

// POST /api/erp/master-data/suppliers - Create new supplier
export const POST = apiHandler(
  { permission: 'products:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      const body = await request.json();

      // Validate input with Zod
      const validatedData = createSupplierSchema.parse(body);

      // Check for duplicate code within organization
      const existing = await prisma.erpSupplier.findFirst({
        where: {
          organizationId: user.organizationId,
          code: validatedData.code,
        },
      });

      if (existing) {
        return createErrorResponse(`Supplier with code '${validatedData.code}' already exists`, 409);
      }

      // Prepare contactInfo JSON
      const contactInfo = {
        email: validatedData.email,
        phone: validatedData.phone,
        contactPerson: validatedData.contactPerson,
      };

      // Create supplier
      const supplier = await prisma.erpSupplier.create({
        data: {
          organizationId: user.organizationId,
          code: validatedData.code,
          name: validatedData.name,
          approvalStatus: validatedData.approvalStatus,
          leadTimeDays: validatedData.leadTimeDays,
          paymentTermsDays: validatedData.paymentTermsDays,
          taxId: validatedData.taxId,
          contactInfo: JSON.stringify(contactInfo),
          isActive: true,
        },
      });

      // Parse contactInfo back for response
      const supplierResponse = {
        ...supplier,
        contactInfo: JSON.parse(supplier.contactInfo || '{}'),
      };

      return createSuccessResponse(supplierResponse, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }

      if (error instanceof Error) {
        console.error('Error creating supplier:', error);
        return createErrorResponse(error.message, 400);
      }

      throw error;
    }
  }
);
