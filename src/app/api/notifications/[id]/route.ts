/**
 * Notification Management API
 * 
 * GET /api/notifications/[id] - Retrieve notification details
 * DELETE /api/notifications/[id] - Delete notification
 * 
 * @module api/notifications/[id]
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { apiHandler, RouteContext, extractParams } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { z } from 'zod';

const paramsSchema = z.object({
  id: cuidSchema,
});

// ============================================================================
// GET - Retrieve notification details
// ============================================================================
export const GET = apiHandler({}, async (request: NextRequest, context) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const { id } = paramsSchema.parse({ id: params?.id || '' });

  const notification = await prisma.notification.findUnique({
    where: { id },
  });

  if (!notification) {
    return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
  }

  // Verify notification belongs to user
  if (notification.userId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return NextResponse.json({ notification });
});

// ============================================================================
// DELETE - Delete notification
// ============================================================================
export const DELETE = apiHandler({}, async (request: NextRequest, context) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const { id } = paramsSchema.parse({ id: params?.id || '' });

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

  await prisma.notification.delete({
    where: { id },
  });

  return NextResponse.json({
    message: 'Notification deleted',
    data: { id },
  });
})
