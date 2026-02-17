/**
 * Database utilities for cart recovery operations
 */

import { prisma } from '@/lib/prisma';
import type { Store } from '@prisma/client';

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

    const totalRevenue = recoveredCarts.reduce((sum: number, cart: { totalValue: number | null }) => sum + (cart.totalValue || 0), 0);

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
  } catch (error: unknown) {
    console.error(`Error getting recovery stats for store ${storeId}:`, error instanceof Error ? error.message : String(error));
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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stores: Store[] = memberships
      .map((m: any) => m.organization.store)
      .filter((store): store is Store => store !== null);
    
    return stores;
  } catch (error: unknown) {
    console.error('Error getting user stores:', error instanceof Error ? error.message : String(error));
    return [];
  }
}