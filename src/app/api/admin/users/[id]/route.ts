/**
 * Admin User Management API
 * 
 * GET /api/admin/users/[id] - Get user details
 * PATCH /api/admin/users/[id] - Update user
 * DELETE /api/admin/users/[id] - Delete user (soft delete)
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const userIdSchema = z.object({
  userId: cuidSchema,
});

const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  accountStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED', 'DELETED']).optional(),
  isSuperAdmin: z.boolean().optional(),
});

export const GET = apiHandler(
  { permission: 'admin:users:read' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { userId } = userIdSchema.parse({ userId: params.id });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        storeStaff: {
          where: { isActive: true },
          include: {
            store: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
        memberships: {
          include: {
            organization: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
        _count: {
          select: {
            notifications: true,
          },
        },
      },
    });

    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    return createSuccessResponse({ user });
  }
);

export const PATCH = apiHandler(
  { permission: 'admin:users:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { userId } = userIdSchema.parse({ userId: params.id });

    const body = await request.json();
    const data = updateUserSchema.parse(body);

    const session = await getServerSession(authOptions);
    
    // Prevent modifying own super admin status
    if (data.isSuperAdmin !== undefined && session?.user?.id === userId) {
      return createErrorResponse('Cannot modify your own super admin status', 400);
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...data,
        statusChangedAt: data.accountStatus ? new Date() : undefined,
        statusChangedBy: data.accountStatus ? session?.user?.id : undefined,
      },
    });

    // Log activity
    if (session?.user?.id) {
      await prisma.platformActivity.create({
        data: {
          actorId: session.user.id,
          targetUserId: userId,
          action: 'USER_UPDATED',
          entityType: 'User',
          entityId: userId,
          description: `Updated user ${updatedUser.name || updatedUser.email}`,
          metadata: JSON.stringify(data),
        },
      });
    }

    return createSuccessResponse({ user: updatedUser, message: 'User updated successfully' });
  }
);

export const DELETE = apiHandler(
  { permission: 'admin:users:delete' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { userId } = userIdSchema.parse({ userId: params.id });

    const session = await getServerSession(authOptions);

    // Prevent self-deletion
    if (session?.user?.id === userId) {
      return createErrorResponse('Cannot delete your own account', 400);
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true, isSuperAdmin: true },
    });

    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    // Prevent deleting other super admins
    if (user.isSuperAdmin) {
      return createErrorResponse('Cannot delete a super admin account', 400);
    }

    // Soft delete - set status to DELETED
    await prisma.user.update({
      where: { id: userId },
      data: {
        accountStatus: 'DELETED',
        statusChangedAt: new Date(),
        statusChangedBy: session?.user?.id,
      },
    });

    // Log activity
    if (session?.user?.id) {
      await prisma.platformActivity.create({
        data: {
          actorId: session.user.id,
          targetUserId: userId,
          action: 'USER_DELETED',
          entityType: 'User',
          entityId: userId,
          description: `Deleted user ${user.name || user.email}`,
        },
      });
    }

    return createSuccessResponse({ message: 'User deleted successfully' });
  }
);
