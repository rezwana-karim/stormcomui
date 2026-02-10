/**
 * Admin User Rejection API
 * 
 * Reject a pending user account.
 * Super Admin only.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendRejectionEmail } from '@/lib/email-service';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const rejectUserQuerySchema = z.object({
  userId: cuidSchema,
});

const rejectSchema = z.object({
  reason: z.string().min(1, 'Rejection reason is required').max(500),
});

/**
 * POST /api/admin/users/[id]/reject
 * Reject a pending user
 */
export const POST = apiHandler(
  { permission: 'admin:manage' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { userId } = rejectUserQuerySchema.parse({ userId: params.id });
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

    // Validate request body
    const body = await request.json();
    const { reason } = rejectSchema.parse(body);

    // Find the user to reject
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

    if (targetUser.accountStatus !== 'PENDING') {
      return createErrorResponse(
        `User is not pending approval (current status: ${targetUser.accountStatus})`,
        400
      );
    }

    // Update user status to REJECTED
    const rejectedUser = await prisma.User.update({
      where: { id: userId },
      data: {
        accountStatus: 'REJECTED',
        statusChangedAt: new Date(),
        statusChangedBy: session.user.id,
        rejectionReason: reason,
      },
      select: {
        id: true,
        name: true,
        email: true,
        accountStatus: true,
        rejectionReason: true,
      },
    });

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId,
        type: 'ACCOUNT_REJECTED',
        title: 'Account Application Not Approved',
        message: `Your account application was not approved. Reason: ${reason}`,
        actionUrl: '/support',
        actionLabel: 'Contact Support',
      },
    });

    // Log platform activity
    await prisma.platformActivity.create({
      data: {
        actorId: session.user.id,
        targetUserId: userId,
        action: 'USER_REJECTED',
        entityType: 'User',
        entityId: userId,
        description: `Rejected user account for ${targetUser.name || targetUser.email}`,
        metadata: JSON.stringify({ reason }),
      },
    });

    // Send rejection email (async, don't block response)
    if (targetUser.email) {
      sendRejectionEmail(
        targetUser.email,
        targetUser.name || 'User',
        reason
      ).catch((err) => console.error('Failed to send rejection email:', err));
    }

    return createSuccessResponse({
      user: rejectedUser,
      message: 'User rejected successfully',
    });
  }
);
