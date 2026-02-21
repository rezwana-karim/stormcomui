import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const ExtendGracePeriodSchema = z.object({
  storeId: z.string().min(1),
  extensionDays: z.number().min(1).max(30), // Allow extending 1-30 days
  reason: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is super admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });

    if (!user?.isSuperAdmin) {
      return NextResponse.json(
        { error: 'Only super admins can extend grace periods' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { storeId, extensionDays, reason } = ExtendGracePeriodSchema.parse(body);

    // Get current subscription
    const subscription = await prisma.subscription.findUnique({
      where: { storeId },
      include: {
        plan: { select: { name: true } },
        store: { select: { name: true } },
      },
    });

    if (!subscription) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
    }

    if (subscription.status !== 'GRACE_PERIOD') {
      return NextResponse.json(
        { error: 'Subscription is not in grace period' },
        { status: 400 }
      );
    }

    // Calculate new grace end date
    const currentGraceEnd = subscription.graceEndsAt ?? new Date();
    const newGraceEnd = new Date(currentGraceEnd);
    newGraceEnd.setDate(newGraceEnd.getDate() + extensionDays);

    // Update subscription
    const updatedSubscription = await prisma.$transaction([
      prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          graceEndsAt: newGraceEnd,
        },
      }),
      prisma.subscriptionLog.create({
        data: {
          subscriptionId: subscription.id,
          changeType: 'GRACE_ENTERED', // Reuse existing change type
          fromStatus: subscription.status,
          toStatus: subscription.status, // Status stays the same
          reason: reason || `Grace period extended by ${extensionDays} days by super admin`,
          performedByRole: 'admin',
          performedByUserId: session.user.id,
          metadata: JSON.stringify({
            previousGraceEnd: currentGraceEnd.toISOString(),
            newGraceEnd: newGraceEnd.toISOString(),
            extensionDays,
            performedBy: session.user.email,
          }),
        },
      }),
      prisma.platformActivity.create({
        data: {
          targetUserId: session.user.id,
          initiatorUserId: session.user.id,
          action: 'SUBSCRIPTION_UPDATED',
          entityType: 'Subscription',
          entityId: subscription.id,
          description: `Super admin extended grace period for "${subscription.store.name}" by ${extensionDays} days`,
          metadata: JSON.stringify({
            storeId,
            storeName: subscription.store.name,
            planName: subscription.plan.name,
            extensionDays,
            previousGraceEnd: currentGraceEnd.toISOString(),
            newGraceEnd: newGraceEnd.toISOString(),
            reason: reason || 'No reason provided',
          }),
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: `Grace period extended by ${extensionDays} days`,
      newGraceEnd: newGraceEnd.toISOString(),
      subscription: updatedSubscription[0],
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    console.error('[EXTEND_GRACE_PERIOD] Error:', error);
    return NextResponse.json(
      { error: 'Failed to extend grace period' },
      { status: 500 }
    );
  }
}
