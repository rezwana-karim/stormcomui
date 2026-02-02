/**
 * Database utilities for cart recovery operations
 */

import { prisma } from '@/lib/prisma';

export async function getStoreRecoveryStats(storeId: string) {
  try {
    console.log('Getting recovery stats for store:', storeId);
    console.log('Prisma client available:', !!prisma);
    
    // Check what tables exist in the database
    try {
      const tables = await prisma.$queryRaw`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name ILIKE '%cart%'
      `;
      console.log('Cart-related tables in database:', tables);
    } catch (tableError) {
      console.error('Error checking tables:', tableError);
    }

    // Check if the cart table exists first
    try {
      const testQuery = await prisma.$queryRaw`SELECT COUNT(*) as count FROM "Cart" LIMIT 1`;
      console.log('Cart table exists, test query result:', testQuery);
    } catch (tableError) {
      console.error('Cart table might not exist:', tableError);
      // Try with lowercase table name
      try {
        const testQuery2 = await prisma.$queryRaw`SELECT COUNT(*) as count FROM "cart" LIMIT 1`;
        console.log('cart (lowercase) table exists, test query result:', testQuery2);
      } catch (tableError2) {
        console.error('cart (lowercase) table also does not exist:', tableError2);
        // Return default stats if table doesn't exist
        return {
          abandoned: 0,
          recovered: 0,
          revenue: 0,
          recoveryRate: 0,
          isEnabled: false,
        };
      }
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    console.log('Attempting to query cart count...');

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

    console.log('Abandoned count query successful:', abandonedCount);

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
    let recoveryConfig = null;
    try {
      recoveryConfig = await prisma.vendorRecoveryConfig.findUnique({
        where: { storeId },
      });
    } catch (configError) {
      console.warn('VendorRecoveryConfig table might not exist:', configError);
    }

    return {
      abandoned: abandonedCount,
      recovered: recoveredCount,
      revenue: totalRevenue,
      recoveryRate: abandonedCount > 0 ? (recoveredCount / abandonedCount) * 100 : 0,
      isEnabled: recoveryConfig?.isEnabled ?? false,
    };
  } catch (error: any) {
    console.error(`Error getting recovery stats for store ${storeId}:`, error);
    console.error('Error details:', {
      name: error?.name || 'Unknown',
      message: error?.message || 'No message',
      stack: error?.stack || 'No stack trace',
    });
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
    console.log('Getting user stores for userId:', userId);
    console.log('Prisma client available:', !!prisma);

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

    console.log('Found stores:', stores.length);
    
    return stores;
  } catch (error: any) {
    console.error('Error getting user stores:', error);
    return [];
  }
}