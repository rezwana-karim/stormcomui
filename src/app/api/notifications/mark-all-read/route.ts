/**
 * Mark All Notifications Read API
 * 
 * POST /api/notifications/mark-all-read - Mark all user's notifications as read
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { apiHandler } from '@/lib/api-middleware';

// ============================================================================
// POST - Mark all notifications as read
// ============================================================================
export const POST = apiHandler({}, async (_request: NextRequest) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Update all unread notifications for this user
  const result = await prisma.notification.updateMany({
    where: {
      userId: session.user.id,
      read: false,
    },
    data: {
      read: true,
      readAt: new Date(),
    },
  });

  return NextResponse.json({
    message: 'All notifications marked as read',
    count: result.count,
  });
});

