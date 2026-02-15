/**
 * GDPR Data Deletion API
 * 
 * POST /api/gdpr/delete - Request account deletion (GDPR right to be forgotten)
 * 
 * @module api/gdpr/delete
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { apiHandler } from '@/lib/api-middleware';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const deleteRequestSchema = z.object({
  userId: z.string().optional(),
  reason: z.string().optional(),
  confirmEmail: z.string().email(),
});

export const POST = apiHandler({}, async (request: NextRequest) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { userId, reason, confirmEmail } = deleteRequestSchema.parse(body);
  const targetUserId = userId || session.user.id;

  // Verify user has permission to delete account
  if (targetUserId !== session.user.id) {
    // In production, check if user is admin
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Verify email matches
  const user = await prisma.user.findUnique({
    where: { id: targetUserId },
  });

  if (!user || user.email !== confirmEmail) {
    return NextResponse.json(
      { error: 'Email confirmation does not match' },
      { status: 400 }
    );
  }

  // Log deletion request (in production, queue for processing)
  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: 'DELETE_REQUEST',
      entityType: 'User',
      entityId: targetUserId,
      changes: JSON.stringify({
        reason,
        requestedAt: new Date().toISOString(),
      }),
    },
  });

  // In production: Queue account deletion (with grace period)
  // For now, return confirmation
  return NextResponse.json({
    message: 'Account deletion request submitted',
    data: {
      requestId: `del_${Date.now()}`,
      userId: targetUserId,
      status: 'pending',
      scheduledDeletionDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
      cancellationDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
    },
  });
});

