/**
 * Single Supplier API Routes
 * Handles individual supplier operations (GET, PUT, DELETE)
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

// Validation schema for updates
const updateSupplierSchema = z.object({
  code: z.string().min(1).max(50).optional(),
  name: z.string().min(1).max(255).optional(),
  contactPerson: z.string().max(255).optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  address: z.string().optional(),
  paymentTermsDays: z.coerce.number().int().min(0).optional(),
  leadTimeDays: z.coerce.number().int().min(0).optional(),
  taxId: z.string().max(100).optional(),
  approvalStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).optional(),
  isActive: z.boolean().optional(),
});

// GET /api/erp/master-data/suppliers/[id] - Get supplier by ID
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
      const supplier = await prisma.erpSupplier.findFirst({
        where: {
          id,
          organizationId: user.organizationId, // Multi-tenancy
        },
      });

      if (!supplier) {
        return createErrorResponse('Supplier not found', 404);
      }

      // Parse contactInfo JSON
      const supplierResponse = {
        ...supplier,
        contactInfo: supplier.contactInfo ? JSON.parse(supplier.contactInfo) : null,
      };

      return createSuccessResponse(supplierResponse);
    } catch (error) {
      console.error('Error fetching supplier:', error);
      return createErrorResponse('Failed to fetch supplier', 500);
    }
  }
);

// PUT /api/erp/master-data/suppliers/[id] - Update supplier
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
      const validatedData = updateSupplierSchema.parse(body);

      // Check supplier exists and belongs to organization
      const existing = await prisma.erpSupplier.findFirst({
        where: {
          id,
          organizationId: user.organizationId,
        },
      });

      if (!existing) {
        return createErrorResponse('Supplier not found', 404);
      }

      // Check for duplicate code if code is being updated
      if (validatedData.code && validatedData.code !== existing.code) {
        const duplicate = await prisma.erpSupplier.findFirst({
          where: {
            organizationId: user.organizationId,
            code: validatedData.code,
            id: { not: id },
          },
        });

        if (duplicate) {
          return createErrorResponse(`Supplier with code '${validatedData.code}' already exists`, 409);
        }
      }

      // Prepare contactInfo JSON if contact fields are being updated
      let contactInfoUpdate = undefined;
      if (validatedData.email || validatedData.phone || validatedData.contactPerson) {
        const currentContactInfo = existing.contactInfo ? JSON.parse(existing.contactInfo) : {};
        contactInfoUpdate = JSON.stringify({
          ...currentContactInfo,
          ...(validatedData.email !== undefined && { email: validatedData.email }),
          ...(validatedData.phone !== undefined && { phone: validatedData.phone }),
          ...(validatedData.contactPerson !== undefined && { contactPerson: validatedData.contactPerson }),
        });
      }

      // Update supplier
      const supplier = await prisma.erpSupplier.update({
        where: { id },
        data: {
          ...(validatedData.code && { code: validatedData.code }),
          ...(validatedData.name && { name: validatedData.name }),
          ...(validatedData.approvalStatus && { approvalStatus: validatedData.approvalStatus }),
          ...(validatedData.leadTimeDays !== undefined && { leadTimeDays: validatedData.leadTimeDays }),
          ...(validatedData.paymentTermsDays !== undefined && { paymentTermsDays: validatedData.paymentTermsDays }),
          ...(validatedData.taxId !== undefined && { taxId: validatedData.taxId }),
          ...(validatedData.isActive !== undefined && { isActive: validatedData.isActive }),
          ...(contactInfoUpdate && { contactInfo: contactInfoUpdate }),
        },
      });

      // Parse contactInfo for response
      const supplierResponse = {
        ...supplier,
        contactInfo: supplier.contactInfo ? JSON.parse(supplier.contactInfo) : null,
      };

      return createSuccessResponse(supplierResponse);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }

      console.error('Error updating supplier:', error);
      return createErrorResponse('Failed to update supplier', 500);
    }
  }
);

// DELETE /api/erp/master-data/suppliers/[id] - Soft delete supplier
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
      // Check supplier exists and belongs to organization
      const existing = await prisma.erpSupplier.findFirst({
        where: {
          id,
          organizationId: user.organizationId,
        },
      });

      if (!existing) {
        return createErrorResponse('Supplier not found', 404);
      }

      // Soft delete by marking as inactive
      await prisma.erpSupplier.update({
        where: { id },
        data: { isActive: false },
      });

      return createSuccessResponse({ message: 'Supplier deleted successfully' });
    } catch (error) {
      console.error('Error deleting supplier:', error);
      return createErrorResponse('Failed to delete supplier', 500);
    }
  }
);
