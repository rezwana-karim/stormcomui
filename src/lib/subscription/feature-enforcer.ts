/**
 * Subscription Feature Enforcement
 *
 * Enforces feature limits based on subscription plan.
 * Checks product counts, staff counts, and feature flags before allowing actions.
 */

import { prisma } from '@/lib/prisma';
import type { FeatureLimits, SubscriptionWithPlan } from './types';

export function getEffectiveFeatureLimits(
  subscription: SubscriptionWithPlan | null
): FeatureLimits {
  if (!subscription) {
    return getFreeTierLimits();
  }

  const overrides = subscription.featureOverrides
    ? (JSON.parse(subscription.featureOverrides) as Partial<FeatureLimits>)
    : {};

  return {
    maxProducts: overrides.maxProducts ?? subscription.plan.maxProducts,
    maxStaff: overrides.maxStaff ?? subscription.plan.maxStaff,
    storageLimitMb: overrides.storageLimitMb ?? subscription.plan.storageLimitMb,
    maxOrders: overrides.maxOrders ?? subscription.plan.maxOrders,
    posEnabled: overrides.posEnabled ?? subscription.plan.posEnabled,
    accountingEnabled: overrides.accountingEnabled ?? subscription.plan.accountingEnabled,
    customDomainEnabled: overrides.customDomainEnabled ?? subscription.plan.customDomainEnabled,
    apiAccessEnabled: overrides.apiAccessEnabled ?? subscription.plan.apiAccessEnabled,
  };
}

function getFreeTierLimits(): FeatureLimits {
  return {
    maxProducts: 10,
    maxStaff: 1,
    storageLimitMb: 100,
    maxOrders: 50,
    posEnabled: false,
    accountingEnabled: false,
    customDomainEnabled: false,
    apiAccessEnabled: false,
  };
}

export interface FeatureCheckResult {
  allowed: boolean;
  currentUsage: number;
  limit: number;
  message?: string;
}

export async function canCreateProduct(
  storeId: string,
  limits: FeatureLimits
): Promise<FeatureCheckResult> {
  const count = await prisma.product.count({
    where: { storeId, deletedAt: null },
  });

  return {
    allowed: count < limits.maxProducts,
    currentUsage: count,
    limit: limits.maxProducts,
    message: count >= limits.maxProducts
      ? `Product limit reached (${count}/${limits.maxProducts}). Upgrade your plan to add more products.`
      : undefined,
  };
}

export async function canAddStaff(
  storeId: string,
  limits: FeatureLimits
): Promise<FeatureCheckResult> {
  const count = await prisma.storeStaff.count({
    where: { storeId, isActive: true },
  });

  return {
    allowed: count < limits.maxStaff,
    currentUsage: count,
    limit: limits.maxStaff,
    message: count >= limits.maxStaff
      ? `Staff limit reached (${count}/${limits.maxStaff}). Upgrade your plan to add more team members.`
      : undefined,
  };
}

export async function canCreateOrder(
  storeId: string,
  limits: FeatureLimits
): Promise<FeatureCheckResult> {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const count = await prisma.order.count({
    where: {
      storeId,
      createdAt: { gte: startOfMonth },
      deletedAt: null,
    },
  });

  return {
    allowed: count < limits.maxOrders,
    currentUsage: count,
    limit: limits.maxOrders,
    message: count >= limits.maxOrders
      ? `Monthly order limit reached (${count}/${limits.maxOrders}). Upgrade your plan to process more orders.`
      : undefined,
  };
}

export function canUseFeature(
  feature: keyof Pick<FeatureLimits, 'posEnabled' | 'accountingEnabled' | 'customDomainEnabled' | 'apiAccessEnabled'>,
  limits: FeatureLimits
): { allowed: boolean; message?: string } {
  const featureNames: Record<string, string> = {
    posEnabled: 'Point of Sale',
    accountingEnabled: 'Accounting',
    customDomainEnabled: 'Custom Domain',
    apiAccessEnabled: 'API Access',
  };

  return {
    allowed: limits[feature],
    message: !limits[feature]
      ? `${featureNames[feature]} is not available on your current plan. Upgrade to unlock this feature.`
      : undefined,
  };
}

export async function getUsageStats(storeId: string) {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [productsUsed, staffUsed, ordersUsed] = await Promise.all([
    prisma.product.count({ where: { storeId, deletedAt: null } }),
    prisma.storeStaff.count({ where: { storeId, isActive: true } }),
    prisma.order.count({
      where: { storeId, createdAt: { gte: startOfMonth }, deletedAt: null },
    }),
  ]);

  return { productsUsed, staffUsed, ordersUsed };
}
