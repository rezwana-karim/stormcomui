import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    if (!storeId) {
      return NextResponse.json({ error: 'Store ID required' }, { status: 400 });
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

    // Get subscription status
    const subscription = await prisma.subscription.findUnique({
      where: { storeId },
      include: {
        plan: {
          select: {
            slug: true,
            name: true,
          },
        },
      },
    });

    if (!subscription) {
      return NextResponse.json({
        isTrialExpired: false,
        trialEndsAt: null,
        hasActiveSubscription: false,
        currentPlanSlug: null,
      });
    }

    const now = new Date();
    const isTrialExpired =
      subscription.status === 'TRIAL' &&
      subscription.trialEndsAt &&
      new Date(subscription.trialEndsAt) < now;

    const hasActiveSubscription =
      subscription.status === 'ACTIVE' ||
      (subscription.status === 'TRIAL' && !isTrialExpired);

    return NextResponse.json({
      isTrialExpired,
      trialEndsAt: subscription.trialEndsAt,
      hasActiveSubscription,
      currentPlanSlug: subscription.plan.slug,
      currentStatus: subscription.status,
    });
  } catch (error) {
    console.error('Trial status check error:', error);
    return NextResponse.json(
      { error: 'Failed to check trial status' },
      { status: 500 }
    );
  }
}
