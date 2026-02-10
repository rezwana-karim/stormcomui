/**
 * Admin User Suspend API
 * 
 * Suspend an active user account.
 * Super Admin only.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendSuspensionEmail, sendApprovalEmail } from '@/lib/email-service';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const suspendUserQuerySchema = z.object({
  userId: cuidSchema,
});

const suspendSchema = z.object({
  reason: z.string().min(1, 'Suspension reason is required').max(500),
});

/**
 * POST /api/admin/users/[id]/suspend
 * Suspend a user
 */
export const POST = apiHandler(
  { permission: 'admin:manage' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { userId } = suspendUserQuerySchema.parse({ userId: params.id });
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    // Check if user is Super Admin
    const currentUser = await prisma.User.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });

    if (!currentUser?.isSuperAdmin) {
      return createErrorResponse('Forbidden - Super Admin access required', 403);
    }

    // Prevent self-suspension
    if (session.user.id === userId) {
      return createErrorResponse('Cannot suspend your own account', 400);
    }

    // Validate request body
    const body = await request.json();
    const { reason } = suspendSchema.parse(body);

    // Find the user to suspend
    const targetUser = await prisma.User.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        accountStatus: true,
        isSuperAdmin: true,
      },
    });

    if (!targetUser) {
      return createErrorResponse('User not found', 404);
    }

    if (targetUser.isSuperAdmin) {
      return createErrorResponse('Cannot suspend a Super Admin account', 400);
    }

    if (targetUser.accountStatus === 'SUSPENDED') {
      return createErrorResponse('User is already suspended', 400);
    }

    // Update user status to SUSPENDED
    const suspendedUser = await prisma.User.update({
      where: { id: userId },
      data: {
        accountStatus: 'SUSPENDED',
        statusChangedAt: new Date(),
        statusChangedBy: session.user.id,
        rejectionReason: reason, // Store suspension reason
      },
      select: {
        id: true,
        name: true,
        email: true,
        accountStatus: true,
      },
    });

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId,
        type: 'ACCOUNT_SUSPENDED',
        title: 'Account Suspended',
        message: `Your account has been suspended. Reason: ${reason}. Please contact support for more information.`,
        actionUrl: '/support',
        actionLabel: 'Contact Support',
      },
    });

    // Log platform activity
    await prisma.platformActivity.create({
      data: {
        actorId: session.user.id,
        targetUserId: userId,
        action: 'USER_SUSPENDED',
        entityType: 'User',
        entityId: userId,
        description: `Suspended user account for ${targetUser.name || targetUser.email}`,
        metadata: JSON.stringify({ reason }),
      },
    });

    // Send suspension email (async, don't block response)
    if (targetUser.email) {
      sendSuspensionEmail(
        targetUser.email,
        targetUser.name || 'User',
        reason
      ).catch((err) => console.error('Failed to send suspension email:', err));
    }

    return createSuccessResponse({
      user: suspendedUser,
      message: 'User suspended successfully',
    });
  }
);

/**
 * DELETE /api/admin/users/[id]/suspend
 * Unsuspend (reactivate) a user
 */
export const DELETE = apiHandler(
  { permission: 'admin:manage' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { userId } = suspendUserQuerySchema.parse({ userId: params.id });
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    // Check if user is Super Admin
    const currentUser = await prisma.User.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });

    if (!currentUser?.isSuperAdmin) {
      return createErrorResponse('Forbidden - Super Admin access required', 403);
    }

    // Find the user
    const targetUser = await prisma.User.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        accountStatus: true,
      },
    });

    if (!targetUser) {
      return createErrorResponse('User not found', 404);
    }

    if (targetUser.accountStatus !== 'SUSPENDED') {
      return createErrorResponse('User is not suspended', 400);
    }

    // Reactivate user
    const reactivatedUser = await prisma.User.update({
      where: { id: userId },
      data: {
        accountStatus: 'APPROVED',
        statusChangedAt: new Date(),
        statusChangedBy: session.user.id,
        rejectionReason: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        accountStatus: true,
      },
    });

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId,
        type: 'ACCOUNT_APPROVED',
        title: 'Account Reactivated',
        message: 'Your account has been reactivated. Welcome back!',
        actionUrl: '/dashboard',
        actionLabel: 'Go to Dashboard',
      },
    });

    // Log platform activity
    await prisma.platformActivity.create({
      data: {
        actorId: session.user.id,
        targetUserId: userId,
        action: 'USER_UNSUSPENDED',
        entityType: 'User',
        entityId: userId,
        description: `Reactivated user account for ${targetUser.name || targetUser.email}`,
      },
    });

    // Send reactivation email (async, don't block response)
    if (targetUser.email) {
      sendApprovalEmail(
        targetUser.email,
        targetUser.name || 'User'
      ).catch((err) => console.error('Failed to send reactivation email:', err));
    }

    return createSuccessResponse({
      user: reactivatedUser,
      message: 'User reactivated successfully',
    });
  }
);
