import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getRemainingDays } from '@/lib/subscription/state-machine';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    if (!storeId) {
      return NextResponse.json({ error: 'Store ID is required' }, { status: 400 });
    }

    // Verify user has access to this store
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      include: {
        organization: {
          include: {
            memberships: {
              where: { userId: session.user.id },
              select: { role: true },
            },
          },
        },
      },
    });

    if (!store || store.organization.memberships.length === 0) {
      return NextResponse.json({ error: 'Store not found or access denied' }, { status: 404 });
    }

    // Get subscription details
    const subscription = await prisma.subscription.findUnique({
      where: { storeId },
      include: {
        plan: {
          select: { name: true },
        },
      },
    });

    if (!subscription) {
      return NextResponse.json({
        isInGracePeriod: false,
        graceEndsAt: null,
        remainingDays: 0,
        currentPlanName: null,
        failedPaymentCount: 0,
      });
    }

    const isInGracePeriod = subscription.status === 'GRACE_PERIOD';
    const remainingDays = subscription.graceEndsAt ? getRemainingDays(subscription.graceEndsAt) : 0;

    return NextResponse.json({
      isInGracePeriod,
      graceEndsAt: subscription.graceEndsAt?.toISOString() ?? null,
      remainingDays,
      currentPlanName: subscription.plan.name,
      failedPaymentCount: subscription.failedPaymentCount ?? 0,
    });
  } catch (error) {
    console.error('[GRACE_PERIOD_STATUS] Error:', error);
    return NextResponse.json(
      { error: 'Failed to check grace period status' },
      { status: 500 }
    );
  }
}
