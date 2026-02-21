// src/lib/subscription/billing-service.ts
// Billing and Subscription Service
// Handles subscription creation and management for stores

import { prisma } from '@/lib/prisma';
import { SubscriptionPlan, SubscriptionStatus } from '@prisma/client';

/**
 * Create a trial subscription for a store
 * @param storeId - The ID of the store
 * @param planId - The ID of the subscription plan (used for plan type determination)
 */
export async function createTrialSubscription(storeId: string, planId: string): Promise<void> {
  // Calculate trial end date (30 days from now)
  const trialEndsAt = new Date();
  trialEndsAt.setDate(trialEndsAt.getDate() + 30);

  // Update store with trial subscription
  await prisma.store.update({
    where: { id: storeId },
    data: {
      subscriptionPlan: SubscriptionPlan.FREE,
      subscriptionStatus: SubscriptionStatus.TRIAL,
      trialEndsAt,
    },
  });
}

/**
 * Upgrade store subscription plan
 * @param storeId - The ID of the store
 * @param plan - The subscription plan to upgrade to
 */
export async function upgradeSubscription(
  storeId: string,
  plan: SubscriptionPlan
): Promise<void> {
  await prisma.store.update({
    where: { id: storeId },
    data: {
      subscriptionPlan: plan,
      subscriptionStatus: SubscriptionStatus.ACTIVE,
    },
  });
}

/**
 * Cancel subscription for a store
 * @param storeId - The ID of the store
 */
export async function cancelSubscription(storeId: string): Promise<void> {
  await prisma.store.update({
    where: { id: storeId },
    data: {
      subscriptionStatus: SubscriptionStatus.CANCELLED,
    },
  });
}
