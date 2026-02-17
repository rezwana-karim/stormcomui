// src/lib/subscription/billing-service.ts
// Subscription and billing service module
// Handles subscription creation, management, and related operations

import { prisma } from '@/lib/prisma';
import { SubscriptionStatus, SubscriptionPlan } from '@prisma/client';

/**
 * Creates a trial subscription for a store
 * Sets the store to TRIAL status with the given plan
 * @param storeId - The ID of the store
 * @param planId - The ID of the subscription plan (currently unused, plan determined by store)
 * @returns Promise resolving to the updated store
 */
export async function createTrialSubscription(
  storeId: string,
  planId?: string
): Promise<any> {
  try {
    // Calculate trial end date (14 days from now)
    const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    // Update store with trial subscription
    const store = await prisma.store.update({
      where: { id: storeId },
      data: {
        subscriptionStatus: SubscriptionStatus.TRIAL,
        subscriptionPlan: SubscriptionPlan.FREE,
        trialEndsAt,
        subscriptionEndsAt: null, // Trial has no end date set initially
      },
    });

    return store;
  } catch (error) {
    console.error(`Error creating trial subscription for store ${storeId}:`, error);
    throw error;
  }
}

/**
 * Updates a store's subscription status
 * @param storeId - The ID of the store
 * @param status - The new subscription status
 */
export async function updateSubscriptionStatus(
  storeId: string,
  status: SubscriptionStatus
): Promise<any> {
  try {
    const store = await prisma.store.update({
      where: { id: storeId },
      data: { subscriptionStatus: status },
    });

    return store;
  } catch (error) {
    console.error(`Error updating subscription status for store ${storeId}:`, error);
    throw error;
  }
}

/**
 * Updates a store's subscription plan
 * @param storeId - The ID of the store
 * @param plan - The new subscription plan tier
 */
export async function updateSubscriptionPlan(
  storeId: string,
  plan: SubscriptionPlan
): Promise<any> {
  try {
    const store = await prisma.store.update({
      where: { id: storeId },
      data: { subscriptionPlan: plan },
    });

    return store;
  } catch (error) {
    console.error(`Error updating subscription plan for store ${storeId}:`, error);
    throw error;
  }
}

/**
 * Gets a store's current subscription info
 * @param storeId - The ID of the store
 */
export async function getStoreSubscription(storeId: string): Promise<any> {
  try {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
        trialEndsAt: true,
        subscriptionEndsAt: true,
      },
    });

    return store;
  } catch (error) {
    console.error(`Error fetching subscription for store ${storeId}:`, error);
    throw error;
  }
}

/**
 * Cancels a subscription
 * @param storeId - The ID of the store
 */
export async function cancelSubscription(storeId: string): Promise<any> {
  try {
    const store = await prisma.store.update({
      where: { id: storeId },
      data: {
        subscriptionStatus: SubscriptionStatus.CANCELED,
        subscriptionEndsAt: new Date(),
      },
    });

    return store;
  } catch (error) {
    console.error(`Error canceling subscription for store ${storeId}:`, error);
    throw error;
  }
}
