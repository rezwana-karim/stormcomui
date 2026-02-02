/**
 * Database utilities for cart recovery operations
 */

import { prisma as db } from '@/lib/prisma';

export async function getStoreRecoveryStats(storeId: string) {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Get recent abandoned carts count
    const abandonedCount = await db.cart.count({
      where: {
        storeId,
        status: 'ABANDONED',
        abandonedAt: {
          gte: thirtyDaysAgo,
        },
      },
    });

    // Get recovered carts count
    const recoveredCount = await db.cart.count({
      where: {
        storeId,
        status: 'RECOVERED',
        recoveredAt: {
          gte: thirtyDaysAgo,
        },
      },
    });

    // Get total recovery revenue
    const recoveredCarts = await db.cart.findMany({
      where: {
        storeId,
        status: 'RECOVERED',
        recoveredAt: {
          gte: thirtyDaysAgo,
        },
      },
      select: {
        totalValue: true,
      },
    });

    const totalRevenue = recoveredCarts.reduce((sum, cart) => sum + cart.totalValue, 0);

    // Check if recovery is enabled
    const recoveryConfig = await db.vendorRecoveryConfig.findUnique({
      where: { storeId },
    });

    return {
      abandoned: abandonedCount,
      recovered: recoveredCount,
      revenue: totalRevenue,
      recoveryRate: abandonedCount > 0 ? (recoveredCount / abandonedCount) * 100 : 0,
      isEnabled: recoveryConfig?.isEnabled ?? false,
    };
  } catch (error) {
    console.error(`Error getting recovery stats for store ${storeId}:`, error);
    return {
      abandoned: 0,
      recovered: 0,
      revenue: 0,
      recoveryRate: 0,
      isEnabled: false,
    };
  }
}

export async function getUserStores(userId: string) {
  try {
    // Get user's accessible stores via organization memberships
    const memberships = await db.membership.findMany({
      where: { userId },
      include: {
        organization: {
          include: {
            store: true,
          },
        },
      },
    });

    return memberships
      .map((m) => m.organization.store)
      .filter((store) => store !== null);
  } catch (error) {
    console.error('Error getting user stores:', error);
    return [];
  }
}