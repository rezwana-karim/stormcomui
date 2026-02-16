/**
 * Subscription Analytics
 *
 * Provides revenue metrics and business analytics for the superadmin dashboard.
 * All queries are optimized with proper indexing and aggregation.
 */

import { prisma } from '@/lib/prisma';
import type { RevenueAnalytics } from './types';

export async function getRevenueAnalytics(): Promise<RevenueAnalytics> {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    activeSubscriptions,
    trialUsers,
    expiredUsers,
    suspendedUsers,
    monthlyPayments,
    failedPayments,
    totalPayments,
    upgrades,
    downgrades,
    revenueByMonth,
    cancelledThisMonth,
  ] = await Promise.all([
    prisma.subscription.count({ where: { status: 'ACTIVE' } }),
    prisma.subscription.count({ where: { status: 'TRIAL' } }),
    prisma.subscription.count({ where: { status: 'EXPIRED' } }),
    prisma.subscription.count({ where: { status: 'SUSPENDED' } }),
    prisma.subPayment.aggregate({
      where: { status: 'SUCCESS', paidAt: { gte: thirtyDaysAgo } },
      _sum: { amount: true },
    }),
    prisma.subPayment.count({
      where: { status: 'FAILED', createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.subPayment.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.subscriptionLog.count({
      where: { changeType: 'UPGRADED', createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.subscriptionLog.count({
      where: { changeType: 'DOWNGRADED', createdAt: { gte: thirtyDaysAgo } },
    }),
    getMonthlyRevenue(12),
    prisma.subscription.count({
      where: { status: 'CANCELLED', cancelledAt: { gte: thirtyDaysAgo } },
    }),
  ]);

  const mrr = monthlyPayments._sum.amount ?? 0;
  const arr = mrr * 12;
  const paymentFailureRate = totalPayments > 0 ? (failedPayments / totalPayments) * 100 : 0;
  const totalActiveStart = activeSubscriptions + cancelledThisMonth;
  const churnRate = totalActiveStart > 0 ? (cancelledThisMonth / totalActiveStart) * 100 : 0;

  return {
    mrr,
    arr,
    activeSubscriptions,
    trialUsers,
    expiredUsers,
    suspendedUsers,
    revenueByMonth,
    paymentFailureRate: Math.round(paymentFailureRate * 100) / 100,
    upgradeCount: upgrades,
    downgradeCount: downgrades,
    churnRate: Math.round(churnRate * 100) / 100,
  };
}

async function getMonthlyRevenue(months: number) {
  const results: { month: string; revenue: number }[] = [];
  const now = new Date();

  for (let i = months - 1; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);

    const revenue = await prisma.subPayment.aggregate({
      where: {
        status: 'SUCCESS',
        paidAt: { gte: start, lte: end },
      },
      _sum: { amount: true },
    });

    results.push({
      month: start.toISOString().slice(0, 7),
      revenue: revenue._sum.amount ?? 0,
    });
  }

  return results;
}

export async function getSubscriptionsByStatus() {
  const [trial, active, gracePeriod, expired, suspended, cancelled] = await Promise.all([
    prisma.subscription.count({ where: { status: 'TRIAL' } }),
    prisma.subscription.count({ where: { status: 'ACTIVE' } }),
    prisma.subscription.count({ where: { status: 'GRACE_PERIOD' } }),
    prisma.subscription.count({ where: { status: 'EXPIRED' } }),
    prisma.subscription.count({ where: { status: 'SUSPENDED' } }),
    prisma.subscription.count({ where: { status: 'CANCELLED' } }),
  ]);

  return { trial, active, gracePeriod, expired, suspended, cancelled };
}

export async function getSubscriptionsForAdmin(params: {
  status?: string;
  planId?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const { status, planId, search, page = 1, limit = 20 } = params;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (planId) where.planId = planId;
  if (search) {
    where.store = {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  const [subscriptions, total] = await Promise.all([
    prisma.subscription.findMany({
      where,
      include: {
        plan: { select: { name: true, slug: true, tier: true } },
        store: { select: { id: true, name: true, slug: true, email: true } },
      },
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.subscription.count({ where }),
  ]);

  return { subscriptions, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function exportSubscriptionReport() {
  const subscriptions = await prisma.subscription.findMany({
    include: {
      plan: { select: { name: true, tier: true, monthlyPrice: true, yearlyPrice: true } },
      store: { select: { name: true, slug: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const headers = [
    'Store Name',
    'Store Email',
    'Plan',
    'Tier',
    'Status',
    'Billing Cycle',
    'Current Price',
    'Period Start',
    'Period End',
    'Auto Renew',
    'Created At',
  ];

  const rows = subscriptions.map((sub) => [
    sub.store.name,
    sub.store.email,
    sub.plan.name,
    sub.plan.tier,
    sub.status,
    sub.billingCycle,
    sub.currentPrice.toString(),
    sub.currentPeriodStart?.toISOString() ?? '',
    sub.currentPeriodEnd?.toISOString() ?? '',
    sub.autoRenew ? 'Yes' : 'No',
    sub.createdAt.toISOString(),
  ]);

  return [headers, ...rows].map((row) => row.join(',')).join('\n');
}

export async function exportPaymentReport() {
  const payments = await prisma.subPayment.findMany({
    include: {
      subscription: {
        include: {
          store: { select: { name: true, email: true } },
          plan: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const headers = [
    'Store Name',
    'Plan',
    'Amount',
    'Currency',
    'Status',
    'Gateway',
    'Transaction ID',
    'Paid At',
    'Created At',
  ];

  const rows = payments.map((p) => [
    p.subscription.store.name,
    p.subscription.plan.name,
    p.amount.toString(),
    p.currency,
    p.status,
    p.gateway,
    p.gatewayTransactionId ?? '',
    p.paidAt?.toISOString() ?? '',
    p.createdAt.toISOString(),
  ]);

  return [headers, ...rows].map((row) => row.join(',')).join('\n');
}
