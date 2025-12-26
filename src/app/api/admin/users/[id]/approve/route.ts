/**
 * Admin User Approval API
 * 
 * Approve a pending user account.
 * Super Admin only.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendApprovalEmail } from '@/lib/email-service';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const approveUserQuerySchema = z.object({
  userId: cuidSchema,
});

/**
 * POST /api/admin/users/[id]/approve
 * Approve a pending user
 */
export const POST = apiHandler(
  { permission: 'admin:manage' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { userId } = approveUserQuerySchema.parse({ userId: params.id });
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    // Check if user is Super Admin
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });

    if (!currentUser?.isSuperAdmin) {
      return createErrorResponse('Forbidden - Super Admin access required', 403);
    }

    // Find the user to approve
    const targetUser = await prisma.user.findUnique({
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

    if (targetUser.accountStatus !== 'PENDING') {
      return createErrorResponse(
        `User is not pending approval (current status: ${targetUser.accountStatus})`,
        400
      );
    }

    // Update user status to APPROVED
    const approvedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        accountStatus: 'APPROVED',
        statusChangedAt: new Date(),
        statusChangedBy: session.user.id,
        approvedAt: new Date(),
        approvedBy: session.user.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        accountStatus: true,
        approvedAt: true,
      },
    });

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId,
        type: 'ACCOUNT_APPROVED',
        title: 'Account Approved!',
        message: 'Your account has been approved. You can now request a store to be created for your business.',
        actionUrl: '/dashboard',
        actionLabel: 'Go to Dashboard',
      },
    });

    // Log platform activity
    await prisma.platformActivity.create({
      data: {
        actorId: session.user.id,
        targetUserId: userId,
        action: 'USER_APPROVED',
        entityType: 'User',
        entityId: userId,
        description: `Approved user account for ${targetUser.name || targetUser.email}`,
      },
    });

    // Send approval email (async, don't block response)
    if (targetUser.email) {
      sendApprovalEmail(
        targetUser.email,
        targetUser.name || 'User'
      ).catch((err) => console.error('Failed to send approval email:', err));
    }

    return createSuccessResponse({
      user: approvedUser,
      message: 'User approved successfully',
    });
  }
);
