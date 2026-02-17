import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { storeId, planId, billingCycle } = body;

    if (!storeId || !planId || !billingCycle) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Verify user has access to this store
    const storeAccess = await prisma.storeStaff.findFirst({
      where: {
        storeId,
        userId: session.user.id,
        isActive: true,
      },
    });

    if (!storeAccess) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Get the target plan
    const plan = await prisma.subscriptionPlanModel.findUnique({
      where: { id: planId },
    });

    if (!plan || !plan.isActive || !plan.isPublic) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }

    // Get current subscription
    const currentSubscription = await prisma.subscription.findUnique({
      where: { storeId },
    });

    if (!currentSubscription) {
      return NextResponse.json(
        { error: 'No subscription found' },
        { status: 404 }
      );
    }

    // Calculate price based on billing cycle
    const price =
      billingCycle === 'YEARLY' ? plan.yearlyPrice : plan.monthlyPrice;

    if (!price || price <= 0) {
      return NextResponse.json(
        { error: 'Invalid plan pricing' },
        { status: 400 }
      );
    }

    const now = new Date();

    // Update subscription to new plan
    const updatedSubscription = await prisma.subscription.update({
      where: { storeId },
      data: {
        planId: plan.id,
        status: 'ACTIVE', // Activate from trial
        billingCycle,
        currentPrice: price,
        updatedAt: now,
        // Clear trial fields
        trialEndsAt: null,
      },
    });

    // Log the subscription change
    await prisma.subscriptionLog.create({
      data: {
        subscriptionId: updatedSubscription.id,
        changeType: 'PLAN_CHANGE',
        toPlanId: plan.id,
        toStatus: 'ACTIVE',
        reason: `Upgraded from trial to ${plan.name} (${billingCycle})`,
        performedBy: session.user.id,
        performedByRole: 'store_owner',
      },
    });

    // Log platform activity
    await prisma.platformActivity.create({
      data: {
        actorId: session.user.id,
        storeId,
        action: 'subscription_upgraded',
        entityType: 'subscription',
        entityId: updatedSubscription.id,
        description: `Store ${storeId} upgraded from trial to ${plan.name}`,
      },
    });

    return NextResponse.json({
      success: true,
      subscription: updatedSubscription,
      message: `Successfully upgraded to ${plan.name}`,
    });
  } catch (error) {
    console.error('Subscription upgrade error:', error);
    return NextResponse.json(
      { error: 'Failed to upgrade subscription' },
      { status: 500 }
    );
  }
}
