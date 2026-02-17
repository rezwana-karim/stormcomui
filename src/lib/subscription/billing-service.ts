/**
 * Subscription Billing Service
 *
 * Core business logic for subscription lifecycle management.
 * Handles plan changes, invoicing, payment processing, and state transitions.
 */

import { prisma } from '@/lib/prisma';

/**
 * Ensures app URL has proper protocol (https:// in production, http:// in dev)
 */
function getAppUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!envUrl) return 'http://localhost:3000';
  if (envUrl.startsWith('http://') || envUrl.startsWith('https://')) return envUrl;
  const protocol = envUrl.includes('localhost') ? 'http://' : 'https://';
  return `${protocol}${envUrl}`;
}
import { getRemainingDays, getExpiryDate, isExpiringSoon } from './state-machine';
import { getEffectiveFeatureLimits, getUsageStats } from './feature-enforcer';
import { getPaymentGateway } from './payment-gateway';
import type { SubscriptionStatus, SubscriptionChangeType, BillingCycle, SubPaymentStatus } from '@prisma/client';
import type { SubscriptionWithPlan, SubscriptionDashboardData, PaymentCheckoutRequest, PaymentGatewayResult } from './types';

const SUBSCRIPTION_INCLUDE = {
  plan: {
    select: {
      id: true,
      name: true,
      slug: true,
      tier: true,
      monthlyPrice: true,
      yearlyPrice: true,
      trialDays: true, // Added to support trial period calculations
      maxProducts: true,
      maxStaff: true,
      storageLimitMb: true,
      maxOrders: true,
      posEnabled: true,
      accountingEnabled: true,
      customDomainEnabled: true,
      apiAccessEnabled: true,
      features: true,
      badge: true,
    },
  },
} as const;

/**
 * Calculate billing period end date using accurate calendar months/years.
 * This ensures billing dates align with actual calendar dates, not just 30/365 days.
 * 
 * @param startDate - The billing period start date
 * @param billingCycle - MONTHLY or YEARLY
 * @returns The end date of the billing period
 * 
 * @example
 * // Monthly: Jan 15 → Feb 15, Feb 15 → Mar 15 (handles varying month lengths)
 * calculateBillingPeriodEnd(new Date('2026-01-15'), 'MONTHLY')
 * // → 2026-02-15
 * 
 * // Yearly: Feb 15 2026 → Feb 15 2027 (handles leap years)
 * calculateBillingPeriodEnd(new Date('2026-02-15'), 'YEARLY')
 * // → 2027-02-15
 */
export function calculateBillingPeriodEnd(startDate: Date, billingCycle: BillingCycle): Date {
  const endDate = new Date(startDate);
  
  if (billingCycle === 'MONTHLY') {
    // Add exactly 1 calendar month
    endDate.setMonth(endDate.getMonth() + 1);
  } else {
    // Add exactly 1 calendar year
    endDate.setFullYear(endDate.getFullYear() + 1);
  }
  
  return endDate;
}

/**
 * Calculate trial end date and billing start date for a plan with trial.
 * The billing period starts AFTER the trial ends.
 * 
 * @param now - Current date/time (usually new Date())
 * @param trialDays - Number of trial days from the plan
 * @param billingCycle - MONTHLY or YEARLY
 * @returns Object with trial end date and when billing period ends
 * 
 * @example
 * // Plan with 14-day trial, monthly billing starting Feb 15
 * const result = calculateTrialAndBillingDates(new Date('2026-02-15'), 14, 'MONTHLY');
 * // result.trialEndDate → 2026-03-01 (14 days later)
 * // result.billingPeriodEnd → 2026-04-01 (1 month after trial ends)
 */
export function calculateTrialAndBillingDates(
  now: Date,
  trialDays: number,
  billingCycle: BillingCycle
): { trialEndDate: Date; billingPeriodEnd: Date } {
  // Calculate trial end (trial days from now)
  const trialEndDate = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);
  
  // Billing period starts from trial end date
  const billingPeriodEnd = calculateBillingPeriodEnd(trialEndDate, billingCycle);
  
  return { trialEndDate, billingPeriodEnd };
}

export async function getSubscription(storeId: string): Promise<SubscriptionWithPlan | null> {
  return prisma.subscription.findUnique({
    where: { storeId },
    include: SUBSCRIPTION_INCLUDE,
  });
}

export async function getDashboardData(storeId: string): Promise<SubscriptionDashboardData> {
  const subscription = await getSubscription(storeId);
  const featureLimits = getEffectiveFeatureLimits(subscription);
  const usage = await getUsageStats(storeId);

  const status = subscription?.status ?? 'TRIAL';
  const expiryDate = subscription
    ? getExpiryDate(
        subscription.status,
        subscription.trialEndsAt,
        subscription.currentPeriodEnd,
        subscription.graceEndsAt
      )
    : null;

  return {
    subscription,
    currentPlan: subscription?.plan.name ?? 'Free',
    status: status as SubscriptionStatus,
    expiryDate,
    remainingDays: getRemainingDays(expiryDate),
    isExpiringSoon: isExpiringSoon(expiryDate),
    featureLimits,
    usage,
  };
}

export async function createTrialSubscription(
  storeId: string,
  planId: string
): Promise<SubscriptionWithPlan> {
  const plan = await prisma.subscriptionPlanModel.findUniqueOrThrow({
    where: { id: planId },
  });

  const now = new Date();
  const trialEnd = new Date(now.getTime() + plan.trialDays * 24 * 60 * 60 * 1000);

  const subscription = await prisma.subscription.create({
    data: {
      storeId,
      planId,
      status: 'TRIAL',
      billingCycle: 'MONTHLY',
      currentPrice: 0,
      trialStartedAt: now,
      trialEndsAt: trialEnd,
      autoRenew: true,
    },
    include: SUBSCRIPTION_INCLUDE,
  });

  await logSubscriptionChange(subscription.id, {
    changeType: 'TRIAL_STARTED',
    toStatus: 'TRIAL',
    reason: `Trial started for plan: ${plan.name}`,
    performedByRole: 'system',
  });

  return subscription;
}

export async function upgradePlan(
  storeId: string,
  newPlanId: string,
  billingCycle: BillingCycle,
  performedBy: string
): Promise<SubscriptionWithPlan> {
  const subscription = await prisma.subscription.findUniqueOrThrow({
    where: { storeId },
    include: SUBSCRIPTION_INCLUDE,
  });

  const newPlan = await prisma.subscriptionPlanModel.findUniqueOrThrow({
    where: { id: newPlanId },
  });

  const price = billingCycle === 'MONTHLY' ? newPlan.monthlyPrice : newPlan.yearlyPrice;
  const now = new Date();
  
  // Check if new plan has trial days (only for users upgrading from free/trial)
  const shouldStartTrial = newPlan.trialDays > 0 && 
    (subscription.status === 'TRIAL' || subscription.plan.tier === 'FREE');
  
  let updateData: any = {
    planId: newPlanId,
    billingCycle,
    currentPrice: price,
    scheduledDowngradePlanId: null,
    scheduledDowngradeAt: null,
  };
  
  if (shouldStartTrial) {
    // Start trial period first, then billing
    const { trialEndDate, billingPeriodEnd } = calculateTrialAndBillingDates(
      now,
      newPlan.trialDays,
      billingCycle
    );
    
    updateData = {
      ...updateData,
      status: 'TRIAL',
      currentPrice: 0, // Free during trial
      trialStartedAt: now,
      trialEndsAt: trialEndDate,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      nextPaymentAt: trialEndDate, // Payment due after trial
    };
  } else {
    // Immediate billing - no trial
    const periodEnd = calculateBillingPeriodEnd(now, billingCycle);
    
    updateData = {
      ...updateData,
      status: 'ACTIVE',
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      nextPaymentAt: periodEnd,
      trialStartedAt: null,
      trialEndsAt: null,
    };
  }

  const updated = await prisma.subscription.update({
    where: { storeId },
    data: updateData,
    include: SUBSCRIPTION_INCLUDE,
  });

  await logSubscriptionChange(subscription.id, {
    changeType: 'UPGRADED',
    fromStatus: subscription.status,
    toStatus: shouldStartTrial ? 'TRIAL' : 'ACTIVE',
    fromPlanId: subscription.planId,
    toPlanId: newPlanId,
    reason: shouldStartTrial 
      ? `Upgraded from ${subscription.plan.name} to ${newPlan.name} with ${newPlan.trialDays}-day trial`
      : `Upgraded from ${subscription.plan.name} to ${newPlan.name}`,
    performedBy,
    performedByRole: 'store_owner',
  });

  return updated;
}

export async function scheduleDowngrade(
  storeId: string,
  newPlanId: string,
  performedBy: string
): Promise<SubscriptionWithPlan> {
  const subscription = await prisma.subscription.findUniqueOrThrow({
    where: { storeId },
    include: SUBSCRIPTION_INCLUDE,
  });

  const newPlan = await prisma.subscriptionPlanModel.findUniqueOrThrow({
    where: { id: newPlanId },
  });

  const updated = await prisma.subscription.update({
    where: { storeId },
    data: {
      scheduledDowngradePlanId: newPlanId,
      scheduledDowngradeAt: subscription.currentPeriodEnd,
    },
    include: SUBSCRIPTION_INCLUDE,
  });

  await logSubscriptionChange(subscription.id, {
    changeType: 'DOWNGRADED',
    fromPlanId: subscription.planId,
    toPlanId: newPlanId,
    reason: `Downgrade to ${newPlan.name} scheduled for ${subscription.currentPeriodEnd?.toISOString()}`,
    performedBy,
    performedByRole: 'store_owner',
  });

  return updated;
}

export async function cancelSubscription(
  storeId: string,
  cancelImmediately: boolean,
  reason: string,
  performedBy: string
): Promise<SubscriptionWithPlan> {
  const subscription = await prisma.subscription.findUniqueOrThrow({
    where: { storeId },
    include: SUBSCRIPTION_INCLUDE,
  });

  const data: Record<string, unknown> = cancelImmediately
    ? { status: 'CANCELLED', cancelledAt: new Date(), autoRenew: false }
    : { cancelAtPeriodEnd: true, autoRenew: false };

  const updated = await prisma.subscription.update({
    where: { storeId },
    data,
    include: SUBSCRIPTION_INCLUDE,
  });

  await logSubscriptionChange(subscription.id, {
    changeType: 'CANCELLED',
    fromStatus: subscription.status,
    toStatus: cancelImmediately ? 'CANCELLED' : subscription.status,
    reason: `Cancelled: ${reason}. ${cancelImmediately ? 'Effective immediately' : 'At period end'}`,
    performedBy,
    performedByRole: 'store_owner',
  });

  return updated;
}

export async function extendSubscription(
  storeId: string,
  days: number,
  reason: string,
  performedBy: string
): Promise<SubscriptionWithPlan> {
  const subscription = await prisma.subscription.findUniqueOrThrow({
    where: { storeId },
    include: SUBSCRIPTION_INCLUDE,
  });

  const currentEnd = subscription.currentPeriodEnd ?? new Date();
  const newEnd = new Date(currentEnd.getTime() + days * 24 * 60 * 60 * 1000);

  const updated = await prisma.subscription.update({
    where: { storeId },
    data: {
      currentPeriodEnd: newEnd,
      nextPaymentAt: newEnd,
      status: 'ACTIVE',
    },
    include: SUBSCRIPTION_INCLUDE,
  });

  await logSubscriptionChange(subscription.id, {
    changeType: 'EXTENDED',
    fromStatus: subscription.status,
    toStatus: 'ACTIVE',
    reason: `Extended by ${days} days: ${reason}`,
    performedBy,
    performedByRole: 'superadmin',
  });

  return updated;
}

export async function suspendSubscription(
  storeId: string,
  reason: string,
  performedBy: string
): Promise<SubscriptionWithPlan> {
  const subscription = await prisma.subscription.findUniqueOrThrow({
    where: { storeId },
    include: SUBSCRIPTION_INCLUDE,
  });

  const updated = await prisma.subscription.update({
    where: { storeId },
    data: { status: 'SUSPENDED', suspendedAt: new Date(), autoRenew: false },
    include: SUBSCRIPTION_INCLUDE,
  });

  await logSubscriptionChange(subscription.id, {
    changeType: 'SUSPENDED',
    fromStatus: subscription.status,
    toStatus: 'SUSPENDED',
    reason,
    performedBy,
    performedByRole: 'superadmin',
  });

  return updated;
}

export async function reactivateSubscription(
  storeId: string,
  reason: string,
  performedBy: string
): Promise<SubscriptionWithPlan> {
  const subscription = await prisma.subscription.findUniqueOrThrow({
    where: { storeId },
    include: SUBSCRIPTION_INCLUDE,
  });

  const now = new Date();
  const periodEnd = calculateBillingPeriodEnd(now, subscription.billingCycle);

  const updated = await prisma.subscription.update({
    where: { storeId },
    data: {
      status: 'ACTIVE',
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      suspendedAt: null,
      cancelledAt: null,
      autoRenew: true,
      failedPaymentCount: 0,
    },
    include: SUBSCRIPTION_INCLUDE,
  });

  await logSubscriptionChange(subscription.id, {
    changeType: 'REACTIVATED',
    fromStatus: subscription.status,
    toStatus: 'ACTIVE',
    reason,
    performedBy,
    performedByRole: 'superadmin',
  });

  return updated;
}

export async function processPaymentCheckout(
  storeId: string,
  request: PaymentCheckoutRequest
): Promise<PaymentGatewayResult> {
  const subscription = await prisma.subscription.findUniqueOrThrow({
    where: { storeId },
    include: {
      ...SUBSCRIPTION_INCLUDE,
      store: {
        include: {
          organization: {
            include: {
              memberships: {
                include: { user: { select: { name: true, email: true } } },
                where: { role: 'OWNER' },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  const plan = await prisma.subscriptionPlanModel.findUniqueOrThrow({
    where: { id: request.planId },
  });

  // Prevent "upgrading" to the same plan
  if (subscription.planId === request.planId && subscription.status === 'ACTIVE') {
    return { success: false, error: 'Already on this plan' };
  }

  const price = request.billingCycle === 'MONTHLY' ? plan.monthlyPrice : plan.yearlyPrice;

  // Free plans don't require payment
  if (price === 0) {
    return { success: true, metadata: { freeUpgrade: true } };
  }

  const gateway = getPaymentGateway(request.gateway);
  const idempotencyKey = `sub_${storeId}_${request.planId}_${request.billingCycle}_${Date.now()}`;

  const owner = subscription.store?.organization?.memberships?.[0]?.user;
  const appUrl = getAppUrl();

  const result = await gateway.createPayment({
    amount: price,
    currency: 'BDT',
    description: `${plan.name} - ${request.billingCycle} subscription`,
    metadata: {
      storeId,
      planId: request.planId,
      subscriptionId: subscription.id,
      billingCycle: request.billingCycle,
      type: 'subscription_upgrade',
    },
    returnUrl: `${appUrl}/api/subscriptions/sslcommerz/success`,
    failUrl: `${appUrl}/api/subscriptions/sslcommerz/fail`,
    cancelUrl: `${appUrl}/api/subscriptions/sslcommerz/cancel`,
    ipnUrl: `${appUrl}/api/subscriptions/sslcommerz/ipn`,
    customerName: owner?.name ?? 'Store Owner',
    customerEmail: owner?.email ?? 'owner@store.com',
  });

  if (result.success && result.transactionId) {
    await prisma.subPayment.create({
      data: {
        subscriptionId: subscription.id,
        amount: price,
        currency: 'BDT',
        status: 'PENDING',
        gateway: request.gateway,
        gatewayTransactionId: result.transactionId,
        idempotencyKey,
        gatewayResponse: JSON.stringify({
          ...result.rawResponse,
          targetPlanId: request.planId,
          targetBillingCycle: request.billingCycle,
        }),
      },
    });
  }

  return {
    success: result.success,
    transactionId: result.transactionId,
    checkoutUrl: result.checkoutUrl,
    error: result.error,
  };
}

export async function handlePaymentWebhook(
  transactionId: string,
  status: SubPaymentStatus,
  gateway: string
): Promise<void> {
  const payment = await prisma.subPayment.findFirst({
    where: { gatewayTransactionId: transactionId },
    include: { subscription: { include: SUBSCRIPTION_INCLUDE } },
  });

  if (!payment) {
    console.warn(`[billing] Payment not found for transaction: ${transactionId}`);
    return;
  }

  // Idempotency: skip if already processed
  if (payment.status === status) return;

  const now = new Date();

  if (status === 'SUCCESS') {
    const subscription = payment.subscription;

    // Extract target plan and billing cycle from the stored gateway response
    let targetPlanId = subscription.planId;
    let targetBillingCycle = subscription.billingCycle;

    if (payment.gatewayResponse) {
      try {
        const resp = typeof payment.gatewayResponse === 'string'
          ? JSON.parse(payment.gatewayResponse)
          : payment.gatewayResponse;
        if (resp.targetPlanId) targetPlanId = resp.targetPlanId;
        if (resp.targetBillingCycle) targetBillingCycle = resp.targetBillingCycle;
      } catch {
        // Use current plan if metadata can't be parsed
      }
    }

    // Calculate billing period using accurate calendar dates
    const periodEnd = calculateBillingPeriodEnd(now, targetBillingCycle);

    const isUpgrade = targetPlanId !== subscription.planId;

    // Get plan name for logging
    let newPlanName = subscription.plan.name;
    if (isUpgrade) {
      const newPlan = await prisma.subscriptionPlanModel.findUnique({
        where: { id: targetPlanId },
        select: { name: true, monthlyPrice: true, yearlyPrice: true },
      });
      newPlanName = newPlan?.name ?? 'Unknown';
    }

    const newPrice = isUpgrade
      ? payment.amount
      : subscription.currentPrice;

    await prisma.$transaction([
      prisma.subPayment.update({
        where: { id: payment.id },
        data: { status: 'SUCCESS', paidAt: now },
      }),
      prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          planId: targetPlanId,
          billingCycle: targetBillingCycle,
          currentPrice: newPrice,
          status: 'ACTIVE',
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          lastPaymentAt: now,
          nextPaymentAt: periodEnd,
          failedPaymentCount: 0,
          autoRenew: true,
          cancelAtPeriodEnd: false,
          scheduledDowngradePlanId: null,
          scheduledDowngradeAt: null,
        },
      }),
    ]);

    const changeType: SubscriptionChangeType = isUpgrade ? 'UPGRADED' : 'PAYMENT_SUCCESS';

    await logSubscriptionChange(subscription.id, {
      changeType,
      fromStatus: subscription.status,
      toStatus: 'ACTIVE',
      fromPlanId: isUpgrade ? subscription.planId : undefined,
      toPlanId: isUpgrade ? targetPlanId : undefined,
      reason: isUpgrade
        ? `Upgraded from ${subscription.plan.name} to ${newPlanName} via ${gateway} payment: ${transactionId}`
        : `Payment succeeded via ${gateway}: ${transactionId}`,
      performedByRole: 'system',
    });

    await createInvoiceForPayment(subscription.id, payment.amount, now, periodEnd);
  } else if (status === 'FAILED') {
    const newFailCount = payment.subscription.failedPaymentCount + 1;
    const nextRetry = new Date(now.getTime() + getRetryDelay(payment.retryCount) * 1000);

    await prisma.$transaction([
      prisma.subPayment.update({
        where: { id: payment.id },
        data: {
          status: 'FAILED',
          failedAt: now,
          retryCount: { increment: 1 },
          nextRetryAt: payment.retryCount < payment.maxRetries ? nextRetry : null,
          lastError: 'Payment failed',
        },
      }),
      prisma.subscription.update({
        where: { id: payment.subscription.id },
        data: { failedPaymentCount: newFailCount },
      }),
    ]);

    await logSubscriptionChange(payment.subscription.id, {
      changeType: 'PAYMENT_FAILED',
      reason: `Payment failed via ${gateway}: ${transactionId} (attempt ${payment.retryCount + 1})`,
      performedByRole: 'system',
    });
  }
}

// Exponential backoff: 1h, 6h, 24h
function getRetryDelay(retryCount: number): number {
  const delays = [3600, 21600, 86400];
  return delays[Math.min(retryCount, delays.length - 1)];
}

async function createInvoiceForPayment(
  subscriptionId: string,
  amount: number,
  periodStart: Date,
  periodEnd: Date
): Promise<void> {
  const invoiceNumber = `INV-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  await prisma.invoice.create({
    data: {
      subscriptionId,
      invoiceNumber,
      status: 'paid',
      subtotal: amount,
      totalAmount: amount,
      periodStart,
      periodEnd,
      issuedAt: new Date(),
      paidAt: new Date(),
      items: {
        create: {
          description: 'Subscription payment',
          quantity: 1,
          unitPrice: amount,
          totalPrice: amount,
        },
      },
    },
  });
}

async function logSubscriptionChange(
  subscriptionId: string,
  data: {
    changeType: SubscriptionChangeType;
    fromStatus?: SubscriptionStatus;
    toStatus?: SubscriptionStatus;
    fromPlanId?: string;
    toPlanId?: string;
    reason?: string;
    performedBy?: string;
    performedByRole?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await prisma.subscriptionLog.create({
    data: {
      subscriptionId,
      changeType: data.changeType,
      fromStatus: data.fromStatus,
      toStatus: data.toStatus,
      fromPlanId: data.fromPlanId,
      toPlanId: data.toPlanId,
      reason: data.reason,
      performedBy: data.performedBy,
      performedByRole: data.performedByRole,
      metadata: data.metadata ? JSON.stringify(data.metadata) : undefined,
    },
  });
}

export async function getBillingHistory(
  subscriptionId: string,
  page = 1,
  limit = 20
) {
  const [invoices, total] = await Promise.all([
    prisma.invoice.findMany({
      where: { subscriptionId },
      include: { items: true, payments: { select: { gateway: true, status: true, paidAt: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.invoice.count({ where: { subscriptionId } }),
  ]);

  return { invoices, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getAvailablePlans() {
  return prisma.subscriptionPlanModel.findMany({
    where: { isActive: true, isPublic: true, deletedAt: null },
    orderBy: { sortOrder: 'asc' },
  });
}
