/**
 * Manually Trigger Abandoned Cart Detection
 * 
 * This script manually runs the abandoned cart detection process
 * instead of waiting for the cron job.
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function detectAbandonedCarts() {
  console.log('\n=== MANUAL ABANDONED CART DETECTION ===\n');
  
  // Get recovery config
  const config = await prisma.vendorRecoveryConfig.findFirst();
  
  if (!config) {
    console.log('❌ No recovery config found');
    return;
  }
  
  console.log(`Store: ${config.storeId}`);
  console.log(`Abandonment delay: ${config.abandonmentDelayMinutes} minutes\n`);
  
  // Calculate cutoff time
  const cutoffTime = new Date();
  cutoffTime.setMinutes(cutoffTime.getMinutes() - config.abandonmentDelayMinutes);
  
  console.log(`Cutoff time: ${cutoffTime.toISOString()}`);
  console.log(`(Carts initiated before this will be marked as abandoned)\n`);
  
  // Find carts to abandon
  const cartsToAbandon = await prisma.cart.findMany({
    where: {
      storeId: config.storeId,
      status: 'CHECKOUT_INITIATED',
      checkoutInitiatedAt: {
        lte: cutoffTime,
      },
      abandonedAt: null,
    },
    select: {
      id: true,
      email: true,
      totalValue: true,
      checkoutInitiatedAt: true,
      _count: {
        select: { items: true }
      }
    },
  });
  
  console.log(`Found ${cartsToAbandon.length} carts to mark as abandoned:\n`);
  
  if (cartsToAbandon.length === 0) {
    console.log('✅ No carts to abandon (either none exist or not enough time has passed)');
    console.log('\nCurrent carts:');
    
    const allCarts = await prisma.cart.findMany({
      where: { storeId: config.storeId },
      orderBy: { updatedAt: 'desc' },
      take: 5,
      select: {
        id: true,
        status: true,
        checkoutInitiatedAt: true,
        _count: { select: { items: true } }
      }
    });
    
    allCarts.forEach((cart, i) => {
      console.log(`  ${i + 1}. ${cart.status} - ${cart._count.items} items`);
      if (cart.checkoutInitiatedAt) {
        const minutesAgo = Math.floor((new Date() - cart.checkoutInitiatedAt) / 1000 / 60);
        console.log(`     Checkout: ${minutesAgo} minutes ago`);
      } else {
        console.log(`     Checkout: Not initiated`);
      }
    });
    
    return;
  }
  
  // Mark as abandoned
  let updated = 0;
  const now = new Date();
  
  for (const cart of cartsToAbandon) {
    const minutesAgo = Math.floor((now - cart.checkoutInitiatedAt) / 1000 / 60);
    
    console.log(`  📦 Cart ${cart.id.substring(0, 8)}...`);
    console.log(`     Items: ${cart._count.items}`);
    console.log(`     Value: $${cart.totalValue?.toFixed(2) || '0.00'}`);
    console.log(`     Email: ${cart.email || 'None'}`);
    console.log(`     Checkout: ${minutesAgo} minutes ago`);
    
    await prisma.cart.update({
      where: { id: cart.id },
      data: {
        status: 'ABANDONED',
        abandonedAt: now,
      },
    });
    
    console.log(`     ✅ Marked as ABANDONED\n`);
    updated++;
  }
  
  console.log(`\n✅ Successfully marked ${updated} carts as ABANDONED`);
  console.log('\nDashboard should now show these abandoned carts!');
  console.log('Refresh your browser to see the update.');
}

async function main() {
  try {
    await detectAbandonedCarts();
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
