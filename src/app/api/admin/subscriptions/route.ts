/**
 * GET /api/admin/subscriptions
 * Superadmin: List all subscriptions with filtering, search, and pagination.
 *
 * POST /api/admin/subscriptions
 * Superadmin: Extend or suspend a store's subscription.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import {
  getSubscriptionsForAdmin,
  extendSubscription,
  suspendSubscription,
  reactivateSubscription,
  upgradePlan,
} from '@/lib/subscription';

async function requireSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, isSuperAdmin: true },
  });

  return user?.isSuperAdmin ? { userId: user.id } : null;
}

export async function GET(request: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const params = {
    status: searchParams.get('status') ?? undefined,
    planId: searchParams.get('planId') ?? undefined,
    search: searchParams.get('search') ?? undefined,
    page: Math.max(1, parseInt(searchParams.get('page') ?? '1')),
    limit: Math.min(50, Math.max(1, parseInt(searchParams.get('limit') ?? '20'))),
  };

  try {
    const result = await getSubscriptionsForAdmin(params);
    return NextResponse.json(result);
  } catch (e) {
    console.error('[admin/subscriptions] GET error:', e);
    return NextResponse.json({ error: 'Failed to fetch subscriptions' }, { status: 500 });
  }
}

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('extend'),
    storeId: z.string().min(1),
    days: z.number().int().positive().max(365),
    reason: z.string().min(1),
  }),
  z.object({
    action: z.literal('suspend'),
    storeId: z.string().min(1),
    reason: z.string().min(1),
  }),
  z.object({
    action: z.literal('reactivate'),
    storeId: z.string().min(1),
    reason: z.string().min(1),
  }),
  z.object({
    action: z.literal('upgrade'),
    storeId: z.string().min(1),
    newPlanId: z.string().min(1),
    billingCycle: z.enum(['MONTHLY', 'YEARLY']),
    reason: z.string().min(1),
  }),
]);

export async function POST(request: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = actionSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request', details: parsed.error.issues }, { status: 400 });
  }

  const { action, storeId, reason } = parsed.data;

  try {
    let subscription;

    switch (action) {
      case 'extend':
        subscription = await extendSubscription(storeId, parsed.data.days, reason, admin.userId);
        break;
      case 'suspend':
        subscription = await suspendSubscription(storeId, reason, admin.userId);
        break;
      case 'reactivate':
        subscription = await reactivateSubscription(storeId, reason, admin.userId);
        break;
      case 'upgrade':
        subscription = await upgradePlan(
          storeId,
          parsed.data.newPlanId,
          parsed.data.billingCycle,
          admin.userId
        );
        break;
    }

    return NextResponse.json({ subscription, message: `Subscription ${action}d successfully` });
  } catch (e) {
    console.error(`[admin/subscriptions] ${action} error:`, e);
    return NextResponse.json({ error: `Failed to ${action} subscription` }, { status: 500 });
  }
}
