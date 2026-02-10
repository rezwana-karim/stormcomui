/**
 * Mark Notification Read API
 * 
 * POST /api/notifications/read - Mark specific notification as read
 * 
 * @module api/notifications/read
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { apiHandler } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { z } from 'zod';

const bodySchema = z.object({
  id: cuidSchema,
  read: z.boolean().optional().default(true),
});

// ============================================================================
// POST - Mark notification as read
// ============================================================================
export const POST = apiHandler({}, async (request: NextRequest) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { id, read } = bodySchema.parse(body);

  // Verify notification belongs to user
  const notification = await prisma.notification.findUnique({
    where: { id },
  });

  if (!notification) {
    return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
  }

  if (notification.userId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Update notification
  const updatedNotification = await prisma.notification.update({
    where: { id },
    data: {
      read,
      readAt: read ? new Date() : null,
    },
  });

  return NextResponse.json({
    message: 'Notification updated',
    notification: updatedNotification,
  });
});

