/**
 * GET /api/admin/plans/[id]
 * Superadmin: Get a single subscription plan by ID.
 *
 * PATCH /api/admin/plans/[id]
 * Superadmin: Update a subscription plan.
 *
 * DELETE /api/admin/plans/[id]
 * Superadmin: Soft-delete a subscription plan.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

async function requireSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, isSuperAdmin: true },
  });

  return user?.isSuperAdmin ? user : null;
}

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const plan = await prisma.subscriptionPlanModel.findUnique({ where: { id } });
    if (!plan) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
    }

    return NextResponse.json({ plan });
  } catch (e) {
    console.error('[admin/plans/[id]] GET error:', e);
    return NextResponse.json({ error: 'Failed to fetch plan' }, { status: 500 });
  }
}

const updatePlanSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  tier: z.enum(['FREE', 'BASIC', 'PRO', 'ENTERPRISE', 'CUSTOM']).optional(),
  description: z.string().nullish(),
  monthlyPrice: z.number().min(0).optional(),
  yearlyPrice: z.number().min(0).optional(),
  maxProducts: z.number().int().min(-1).optional(),
  maxStaff: z.number().int().min(-1).optional(),
  storageLimitMb: z.number().int().min(0).optional(),
  maxOrders: z.number().int().min(-1).optional(),
  trialDays: z.number().int().min(0).optional(),
  gracePeriodDays: z.number().int().min(0).optional(),
  posEnabled: z.boolean().optional(),
  accountingEnabled: z.boolean().optional(),
  customDomainEnabled: z.boolean().optional(),
  apiAccessEnabled: z.boolean().optional(),
  dedicatedSupport: z.boolean().optional(),
  features: z.string().nullish(),
  badge: z.string().nullish(),
  isActive: z.boolean().optional(),
  isPublic: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(request: NextRequest, context: RouteContext) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;

  const parsed = updatePlanSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request', details: parsed.error.issues }, { status: 400 });
  }

  try {
    const plan = await prisma.subscriptionPlanModel.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ plan, message: 'Plan updated' });
  } catch (e) {
    console.error('[admin/plans/[id]] PATCH error:', e);
    return NextResponse.json({ error: 'Failed to update plan' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const activeSubscriptions = await prisma.subscription.count({
      where: { planId: id, status: { in: ['ACTIVE', 'TRIAL', 'GRACE_PERIOD'] } },
    });

    if (activeSubscriptions > 0) {
      return NextResponse.json(
        { error: `Cannot delete plan with ${activeSubscriptions} active subscriptions` },
        { status: 409 }
      );
    }

    await prisma.subscriptionPlanModel.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false, isPublic: false },
    });

    return NextResponse.json({ message: 'Plan soft-deleted' });
  } catch (e) {
    console.error('[admin/plans/[id]] DELETE error:', e);
    return NextResponse.json({ error: 'Failed to delete plan' }, { status: 500 });
  }
}
