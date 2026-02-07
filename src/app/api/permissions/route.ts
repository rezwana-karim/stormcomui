/**
 * Permissions API
 */

import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { AVAILABLE_PERMISSIONS, SUGGESTED_ROLE_TEMPLATES } from '@/lib/custom-role-permissions';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'permissions:read' },
  async (_request: NextRequest) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);
    
    const user = await prisma.User.findUnique({
      where: { id: session!.user!.id },
      select: {
        isSuperAdmin: true,
        StoreStaff: {
          where: { isActive: true, role: { in: ['STORE_ADMIN', 'OWNER'] } },
          select: { storeId: true },
        },
        Membership: {
          where: { role: { in: ['OWNER', 'ADMIN'] } },
          select: { organizationId: true },
        },
      },
    });
    
    if (!user) {
      return createErrorResponse('User not found', 404);
    }
    
    const hasAdminAccess = user.isSuperAdmin || 
      user.StoreStaff.length > 0 || 
      user.Membership.length > 0;
    
    if (!hasAdminAccess) {
      return createErrorResponse('Admin access required', 403);
    }

    return createSuccessResponse({
      permissions: AVAILABLE_PERMISSIONS,
      templates: SUGGESTED_ROLE_TEMPLATES,
    });
  }
);

