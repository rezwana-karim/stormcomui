/**
 * PATCH /api/notifications/[id]/read
 * 
 * Mark notification as read
 * 
 * @requires Authentication
 * @returns Updated notification
 */

import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, RouteContext, extractParams } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

// Mock notification storage - TODO: Use database
const mockNotifications = new Map([
  ['1', { id: '1', userId: 'user-1', isRead: false, title: 'New Order' }],
  ['2', { id: '2', userId: 'user-1', isRead: false, title: 'Low Stock' }],
  ['3', { id: '3', userId: 'user-1', isRead: true, title: 'Review Posted' }],
]);

export const PATCH = apiHandler({}, async (
  request: NextRequest,
  context
) => {
  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const notificationId = cuidSchema.parse(params?.id || '');

  // Mock implementation
  const notification = mockNotifications.get(notificationId);

  if (!notification) {
    return NextResponse.json(
      { error: 'Notification not found' },
      { status: 404 }
    );
  }

  if (notification.isRead) {
    return NextResponse.json({
      success: true,
      data: notification,
      message: 'Notification already marked as read',
    });
  }

  // Update in mock storage
  notification.isRead = true;
  mockNotifications.set(notificationId, notification);

  return NextResponse.json({
    success: true,
    data: notification,
    message: 'Notification marked as read',
  });
});
