/**
 * Database utilities for cart recovery operations
 */

import { prisma } from '@/lib/prisma';

export async function getStoreRecoveryStats(storeId: string) {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Get recent abandoned carts count
    const abandonedCount = await prisma.cart.count({
      where: {
        storeId,
        status: 'ABANDONED',
        abandonedAt: {
          gte: thirtyDaysAgo,
        },
      },
    });

    // Get recovered carts count
    const recoveredCount = await prisma.cart.count({
      where: {
        storeId,
        status: 'RECOVERED',
        recoveredAt: {
          gte: thirtyDaysAgo,
        },
      },
    });

    // Get total recovery revenue
    const recoveredCarts = await prisma.cart.findMany({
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

    const totalRevenue = recoveredCarts.reduce((sum: number, cart: any) => sum + (cart.totalValue || 0), 0);

    // Check if recovery is enabled
    const recoveryConfig = await prisma.vendorRecoveryConfig.findUnique({
      where: { storeId },
    });

    return {
      abandoned: abandonedCount,
      recovered: recoveredCount,
      revenue: totalRevenue,
      recoveryRate: abandonedCount > 0 ? (recoveredCount / abandonedCount) * 100 : 0,
      isEnabled: recoveryConfig?.isEnabled ?? false,
    };
  } catch (error: any) {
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
    const memberships = await prisma.membership.findMany({
      where: { userId },
      include: {
        organization: {
          include: {
            store: true,
          },
        },
      },
    });

    const stores = memberships
      .map((m: any) => m.organization.store)
      .filter((store: any) => store !== null);
    
    return stores;
  } catch (error: any) {
    console.error('Error getting user stores:', error);
    return [];
  }
}