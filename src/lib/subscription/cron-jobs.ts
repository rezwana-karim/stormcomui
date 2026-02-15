/**
 * Subscription Background Jobs
 *
 * Cron-style jobs for subscription lifecycle management.
 * These should be called from an external scheduler (e.g., Vercel Cron, node-cron, BullMQ).
 */

import { prisma } from '@/lib/prisma';
import { getPaymentGateway } from './payment-gateway';
import {
  notifyExpiryWarning,
  notifyGracePeriod,
  notifySubscriptionExpired,
} from './notification-service';

/**
 * Check and process expired trials.
 * Runs daily - converts expired trials to ACTIVE (if auto-renew) or EXPIRED.
 */
export async function processExpiredTrials(): Promise<{ processed: number }> {
  const now = new Date();

  const expiredTrials = await prisma.subscription.findMany({
    where: {
      status: 'TRIAL',
      trialEndsAt: { lte: now },
    },
    include: {
      plan: true,
      store: {
        select: { id: true, name: true, organizationId: true },
        include: {
          organization: {
            include: { memberships: { where: { role: 'OWNER' }, select: { userId: true } } },
          },
        },
      } as never,
    },
  });

  for (const sub of expiredTrials) {
    if (sub.autoRenew) {
      const periodEnd = new Date(
        now.getTime() +
          (sub.billingCycle === 'MONTHLY' ? 30 : 365) * 24 * 60 * 60 * 1000
      );

      await prisma.$transaction([
        prisma.subscription.update({
          where: { id: sub.id },
          data: {
            status: 'ACTIVE',
            currentPeriodStart: now,
            currentPeriodEnd: periodEnd,
            nextPaymentAt: periodEnd,
          },
        }),
        prisma.subscriptionLog.create({
          data: {
            subscriptionId: sub.id,
            changeType: 'TRIAL_CONVERTED',
            fromStatus: 'TRIAL',
            toStatus: 'ACTIVE',
            reason: 'Trial converted automatically (auto-renew enabled)',
            performedByRole: 'system',
          },
        }),
      ]);
    } else {
      await prisma.$transaction([
        prisma.subscription.update({
          where: { id: sub.id },
          data: { status: 'EXPIRED' },
        }),
        prisma.subscriptionLog.create({
          data: {
            subscriptionId: sub.id,
            changeType: 'EXPIRED',
            fromStatus: 'TRIAL',
            toStatus: 'EXPIRED',
            reason: 'Trial expired without auto-renew',
            performedByRole: 'system',
          },
        }),
      ]);
    }
  }

  return { processed: expiredTrials.length };
}

/**
 * Check active subscriptions nearing expiry and enter grace period.
 * Runs daily.
 */
export async function processExpiringSubscriptions(): Promise<{ processed: number }> {
  const now = new Date();

  const expiring = await prisma.subscription.findMany({
    where: {
      status: 'ACTIVE',
      currentPeriodEnd: { lte: now },
      autoRenew: false,
    },
    include: {
      plan: { select: { gracePeriodDays: true, name: true } },
    },
  });

  for (const sub of expiring) {
    const graceEnd = new Date(
      now.getTime() + sub.plan.gracePeriodDays * 24 * 60 * 60 * 1000
    );

    await prisma.$transaction([
      prisma.subscription.update({
        where: { id: sub.id },
        data: { status: 'GRACE_PERIOD', graceEndsAt: graceEnd },
      }),
      prisma.subscriptionLog.create({
        data: {
          subscriptionId: sub.id,
          changeType: 'GRACE_ENTERED',
          fromStatus: 'ACTIVE',
          toStatus: 'GRACE_PERIOD',
          reason: `Subscription period ended. Grace period: ${sub.plan.gracePeriodDays} days.`,
          performedByRole: 'system',
        },
      }),
    ]);
  }

  return { processed: expiring.length };
}

/**
 * Process grace period expirations.
 * Runs daily.
 */
export async function processGracePeriodExpiry(): Promise<{ processed: number }> {
  const now = new Date();

  const expired = await prisma.subscription.findMany({
    where: {
      status: 'GRACE_PERIOD',
      graceEndsAt: { lte: now },
    },
  });

  for (const sub of expired) {
    await prisma.$transaction([
      prisma.subscription.update({
        where: { id: sub.id },
        data: { status: 'EXPIRED' },
      }),
      prisma.subscriptionLog.create({
        data: {
          subscriptionId: sub.id,
          changeType: 'EXPIRED',
          fromStatus: 'GRACE_PERIOD',
          toStatus: 'EXPIRED',
          reason: 'Grace period ended without payment',
          performedByRole: 'system',
        },
      }),
    ]);
  }

  return { processed: expired.length };
}

/**
 * Send expiry reminder notifications.
 * Runs daily - sends reminders at 5 days, 2 days, and 0 days before expiry.
 */
export async function sendExpiryReminders(): Promise<{ sent: number }> {
  const now = new Date();
  let sentCount = 0;

  for (const daysBefore of [5, 2, 0]) {
    const targetDate = new Date(now.getTime() + daysBefore * 24 * 60 * 60 * 1000);
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const subsExpiring = await prisma.subscription.findMany({
      where: {
        OR: [
          { status: 'TRIAL', trialEndsAt: { gte: startOfDay, lte: endOfDay } },
          { status: 'ACTIVE', currentPeriodEnd: { gte: startOfDay, lte: endOfDay } },
        ],
      },
      include: {
        store: {
          select: {
            name: true,
            organization: {
              select: {
                memberships: {
                  where: { role: { in: ['OWNER', 'ADMIN'] } },
                  select: { userId: true },
                },
              },
            },
          },
        },
        plan: { select: { name: true } },
      },
    });

    for (const sub of subsExpiring) {
      const ownerIds = sub.store.organization.memberships.map((m) => m.userId);
      for (const userId of ownerIds) {
        await notifyExpiryWarning(userId, sub.store.name, daysBefore, sub.plan.name);
        sentCount++;
      }
    }
  }

  return { sent: sentCount };
}

/**
 * Retry failed payments with exponential backoff.
 * Runs every hour.
 */
export async function retryFailedPayments(): Promise<{ retried: number; succeeded: number }> {
  const now = new Date();

  const failedPayments = await prisma.subPayment.findMany({
    where: {
      status: 'FAILED',
      retryCount: { lt: 3 },
      nextRetryAt: { lte: now },
    },
    include: {
      subscription: {
        include: { plan: true },
      },
    },
  });

  let succeeded = 0;

  for (const payment of failedPayments) {
    try {
      const gateway = getPaymentGateway(payment.gateway);
      const result = await gateway.getPaymentStatus(payment.gatewayTransactionId ?? '');

      if (result.status === 'success') {
        const periodEnd = new Date(
          now.getTime() +
            (payment.subscription.billingCycle === 'MONTHLY' ? 30 : 365) *
              24 * 60 * 60 * 1000
        );

        await prisma.$transaction([
          prisma.subPayment.update({
            where: { id: payment.id },
            data: { status: 'SUCCESS', paidAt: now },
          }),
          prisma.subscription.update({
            where: { id: payment.subscriptionId },
            data: {
              status: 'ACTIVE',
              currentPeriodStart: now,
              currentPeriodEnd: periodEnd,
              lastPaymentAt: now,
              failedPaymentCount: 0,
            },
          }),
        ]);
        succeeded++;
      } else {
        const nextRetry = new Date(now.getTime() + getRetryDelay(payment.retryCount) * 1000);

        await prisma.subPayment.update({
          where: { id: payment.id },
          data: {
            retryCount: { increment: 1 },
            nextRetryAt: payment.retryCount + 1 < payment.maxRetries ? nextRetry : null,
            lastError: `Retry ${payment.retryCount + 1} failed`,
          },
        });
      }
    } catch (error) {
      console.error(`[cron] Payment retry failed for ${payment.id}:`, error);
    }
  }

  return { retried: failedPayments.length, succeeded };
}

function getRetryDelay(retryCount: number): number {
  const delays = [3600, 21600, 86400];
  return delays[Math.min(retryCount, delays.length - 1)];
}

/**
 * Process scheduled downgrades.
 * Runs daily at billing cycle boundaries.
 */
export async function processScheduledDowngrades(): Promise<{ processed: number }> {
  const now = new Date();

  const pendingDowngrades = await prisma.subscription.findMany({
    where: {
      scheduledDowngradePlanId: { not: null },
      scheduledDowngradeAt: { lte: now },
    },
    include: {
      plan: { select: { name: true } },
      scheduledDowngradePlan: true,
    },
  });

  for (const sub of pendingDowngrades) {
    if (!sub.scheduledDowngradePlan) continue;

    const newPrice =
      sub.billingCycle === 'MONTHLY'
        ? sub.scheduledDowngradePlan.monthlyPrice
        : sub.scheduledDowngradePlan.yearlyPrice;

    await prisma.$transaction([
      prisma.subscription.update({
        where: { id: sub.id },
        data: {
          planId: sub.scheduledDowngradePlanId!,
          currentPrice: newPrice,
          scheduledDowngradePlanId: null,
          scheduledDowngradeAt: null,
        },
      }),
      prisma.subscriptionLog.create({
        data: {
          subscriptionId: sub.id,
          changeType: 'DOWNGRADED',
          fromPlanId: sub.planId,
          toPlanId: sub.scheduledDowngradePlanId!,
          reason: `Scheduled downgrade from ${sub.plan.name} to ${sub.scheduledDowngradePlan.name}`,
          performedByRole: 'system',
        },
      }),
    ]);
  }

  return { processed: pendingDowngrades.length };
}

/**
 * Auto-renew active subscriptions.
 * Runs daily.
 */
export async function processAutoRenewals(): Promise<{ renewed: number; failed: number }> {
  const now = new Date();

  const expiring = await prisma.subscription.findMany({
    where: {
      status: 'ACTIVE',
      autoRenew: true,
      currentPeriodEnd: { lte: now },
    },
    include: { plan: true },
  });

  let renewed = 0;
  let failed = 0;

  for (const sub of expiring) {
    const price =
      sub.billingCycle === 'MONTHLY' ? sub.plan.monthlyPrice : sub.plan.yearlyPrice;
    const periodEnd = new Date(
      now.getTime() + (sub.billingCycle === 'MONTHLY' ? 30 : 365) * 24 * 60 * 60 * 1000
    );

    // Free plans auto-renew without payment
    if (price === 0) {
      await prisma.$transaction([
        prisma.subscription.update({
          where: { id: sub.id },
          data: {
            currentPeriodStart: now,
            currentPeriodEnd: periodEnd,
            nextPaymentAt: periodEnd,
          },
        }),
        prisma.subscriptionLog.create({
          data: {
            subscriptionId: sub.id,
            changeType: 'RENEWED',
            fromStatus: 'ACTIVE',
            toStatus: 'ACTIVE',
            reason: 'Free plan auto-renewed',
            performedByRole: 'system',
          },
        }),
      ]);
      renewed++;
    } else {
      // Paid plans: initiate SSLCommerz auto-renewal payment
      try {
        const { processPaymentCheckout } = await import('./billing-service');

        const checkoutResult = await processPaymentCheckout(sub.storeId, {
          planId: sub.planId,
          billingCycle: sub.billingCycle,
          gateway: 'sslcommerz',
        });

        if (checkoutResult.success) {
          await prisma.subscriptionLog.create({
            data: {
              subscriptionId: sub.id,
              changeType: 'RENEWED',
              fromStatus: 'ACTIVE',
              toStatus: 'ACTIVE',
              reason: `Auto-renewal payment initiated via SSLCommerz (txn: ${checkoutResult.transactionId})`,
              performedByRole: 'system',
            },
          });
          renewed++;
        } else {
          // SSLCommerz payment init failed — create pending manual payment as fallback
          await prisma.subPayment.create({
            data: {
              subscriptionId: sub.id,
              amount: sub.priceOverride ?? price,
              currency: 'BDT',
              status: 'PENDING',
              gateway: 'sslcommerz',
              idempotencyKey: `renew_${sub.id}_${now.getTime()}`,
              lastError: checkoutResult.error || 'Auto-renewal payment init failed',
            },
          });
          failed++;
        }
      } catch (error) {
        console.error(`[cron] Auto-renewal failed for subscription ${sub.id}:`, error);
        // Fallback: create pending payment record
        await prisma.subPayment.create({
          data: {
            subscriptionId: sub.id,
            amount: sub.priceOverride ?? price,
            currency: 'BDT',
            status: 'PENDING',
            gateway: 'sslcommerz',
            idempotencyKey: `renew_${sub.id}_${now.getTime()}`,
            lastError: error instanceof Error ? error.message : 'Unknown error',
          },
        });
        failed++;
      }
    }
  }

  return { renewed, failed };
}
