/**
 * Store Role Request Detail API
 * 
 * GET    /api/stores/[id]/role-requests/[requestId] - Get request details
 * PATCH  /api/stores/[id]/role-requests/[requestId] - Update request
 * DELETE /api/stores/[id]/role-requests/[requestId] - Cancel request
 */

import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { validatePermissions } from '@/lib/custom-role-permissions';

// Validation schema for updating role request
const updateRoleRequestSchema = z.object({
  roleName: z.string()
    .min(2)
    .max(50)
    .regex(/^[a-zA-Z0-9\s\-_]+$/)
    .optional(),
  roleDescription: z.string().max(500).optional(),
  permissions: z.array(z.string()).min(1).optional(),
  justification: z.string().max(1000).optional(),
});

type RouteContext = {
  params: Promise<{ id: string; requestId: string }>;
};

const getParamsSchema = z.object({
  storeId: cuidSchema,
  requestId: cuidSchema,
});

/**
 * GET /api/stores/[id]/role-requests/[requestId]
 */
export const GET = apiHandler(
  { permission: 'staff:read' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId, requestId } = getParamsSchema.parse({ 
      storeId: params.id, 
      requestId: params.requestId 
    });
    
    const roleRequest = await prisma.customRoleRequest.findFirst({
      where: { id: requestId, storeId },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
        reviewer: {
          select: { id: true, name: true, email: true },
        },
        store: {
          select: { id: true, name: true, slug: true },
        },
        customRole: true,
      },
    });
    
    if (!roleRequest) {
      return createErrorResponse('Role request not found', 404);
    }
    
    return createSuccessResponse({
      request: {
        ...roleRequest,
        permissions: JSON.parse(roleRequest.permissions),
        modifiedPermissions: roleRequest.modifiedPermissions 
          ? JSON.parse(roleRequest.modifiedPermissions) 
          : null,
      },
    });
  }
);

/**
 * PATCH /api/stores/[id]/role-requests/[requestId]
 * 
 * Update a role request (only if status is PENDING or INFO_REQUESTED)
 */
export const PATCH = apiHandler(
  { permission: 'staff:manage' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId, requestId } = getParamsSchema.parse({ 
      storeId: params.id, 
      requestId: params.requestId 
    });
    
    // Get existing request
    const existingRequest = await prisma.customRoleRequest.findFirst({
      where: { id: requestId, storeId },
    });
    
    if (!existingRequest) {
      return createErrorResponse('Role request not found', 404);
    }
    
    // Can only update if PENDING or INFO_REQUESTED
    if (!['PENDING', 'INFO_REQUESTED'].includes(existingRequest.status)) {
      return createErrorResponse('Cannot update request in current status', 400);
    }
    
    // Parse and validate
    const body = await request.json();
    const data = updateRoleRequestSchema.parse(body);
    
    // Validate permissions if provided
    if (data.permissions) {
      const permissionValidation = validatePermissions(data.permissions);
      if (!permissionValidation.valid) {
        return createErrorResponse(
          JSON.stringify({ error: 'Invalid permissions', details: permissionValidation.errors }),
          400
        );
      }
    }
    
    // Check for duplicate role name if changed
    if (data.roleName && data.roleName !== existingRequest.roleName) {
      const existingRole = await prisma.customRole.findUnique({
        where: {
          storeId_name: { storeId, name: data.roleName },
        },
      });
      
      if (existingRole) {
        return createErrorResponse('A custom role with this name already exists', 400);
      }
    }
    
    // Update request
    const updatedRequest = await prisma.customRoleRequest.update({
      where: { id: requestId },
      data: {
        ...(data.roleName && { roleName: data.roleName }),
        ...(data.roleDescription !== undefined && { roleDescription: data.roleDescription }),
        ...(data.permissions && { permissions: JSON.stringify(data.permissions) }),
        ...(data.justification !== undefined && { justification: data.justification }),
        // Reset to PENDING if was INFO_REQUESTED
        ...(existingRequest.status === 'INFO_REQUESTED' && { status: 'PENDING' }),
      },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });
    
    return createSuccessResponse({
      request: {
        ...updatedRequest,
        permissions: JSON.parse(updatedRequest.permissions),
      },
      message: 'Role request updated successfully',
    });
  }
);

/**
 * DELETE /api/stores/[id]/role-requests/[requestId]
 * 
 * Cancel a role request (only if status is PENDING or INFO_REQUESTED)
 */
export const DELETE = apiHandler(
  { permission: 'staff:manage' },
  async (request: NextRequest, context) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = (await getServerSession(authOptions))!;
    
    const params = await (context as RouteContext).params;
    const { storeId, requestId } = getParamsSchema.parse({ 
      storeId: params.id, 
      requestId: params.requestId 
    });
    
    // Get existing request
    const existingRequest = await prisma.customRoleRequest.findFirst({
      where: { id: requestId, storeId },
    });
    
    if (!existingRequest) {
      return createErrorResponse('Role request not found', 404);
    }
    
    // Can only cancel if PENDING or INFO_REQUESTED
    if (!['PENDING', 'INFO_REQUESTED'].includes(existingRequest.status)) {
      return createErrorResponse('Cannot cancel request in current status', 400);
    }
    
    // Update status to CANCELLED
    await prisma.customRoleRequest.update({
      where: { id: requestId },
      data: { status: 'CANCELLED' },
    });
    
    // Log activity
    await prisma.platformActivity.create({
      data: {
        actorId: session.user!.id,
        storeId,
        action: 'ROLE_REQUEST_CANCELLED',
        entityType: 'CustomRoleRequest',
        entityId: requestId,
        description: `Cancelled custom role request "${existingRequest.roleName}"`,
      },
    });
    
    return createSuccessResponse({
      success: true,
      message: 'Role request cancelled',
    });
  }
);


