/**
 * Reject Store Request API
 * 
 * Super Admin endpoint to reject a store request.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const rejectStoreQuerySchema = z.object({
  requestId: cuidSchema,
});

const rejectSchema = z.object({
  reason: z.string().min(10, 'Please provide a detailed reason (at least 10 characters)').max(500),
});

export const POST = apiHandler(
  { permission: 'admin:manage' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { requestId } = rejectStoreQuerySchema.parse({ requestId: params.id });
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    // Check if user is Super Admin
    const currentUser = await prisma.User.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true, name: true },
    });

    if (!currentUser?.isSuperAdmin) {
      return createErrorResponse('Forbidden - Super Admin access required', 403);
    }

    // Get the store request
    const storeRequest = await prisma.storeRequest.findUnique({
      where: { id: requestId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!storeRequest) {
      return createErrorResponse('Store request not found', 404);
    }

    if (storeRequest.status !== 'PENDING') {
      return createErrorResponse(
        `Request has already been ${storeRequest.status.toLowerCase()}`,
        400
      );
    }

    // Validate request body
    const body = await request.json();
    const { reason } = rejectSchema.parse(body);

    // Update store request
    const updatedRequest = await prisma.storeRequest.update({
      where: { id: requestId },
      data: {
        status: 'REJECTED',
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
        rejectionReason: reason,
      },
    });

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId: storeRequest.userId,
        type: 'STORE_REQUEST_REJECTED',
        title: 'Store Request Not Approved',
        message: `Your request for "${storeRequest.storeName}" was not approved. Reason: ${reason}`,
        actionUrl: '/dashboard/store-request',
        actionLabel: 'Submit New Request',
      },
    });

    // Log platform activity
    await prisma.platformActivity.create({
      data: {
        actorId: session.user.id,
        targetUserId: storeRequest.userId,
        action: 'STORE_REQUEST_REJECTED',
        entityType: 'StoreRequest',
        entityId: requestId,
        description: `Rejected store request for "${storeRequest.storeName}" by ${storeRequest.user.name || storeRequest.user.email}. Reason: ${reason}`,
      },
    });

    return createSuccessResponse({
      data: updatedRequest,
      message: 'Store request rejected',
    });
  }
);
