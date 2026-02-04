const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCartStatuses() {
  try {
    const carts = await prisma.cart.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true,
        status: true,
        storeId: true,
        sessionId: true,
        createdAt: true,
        updatedAt: true,
        checkoutInitiatedAt: true,
        abandonedAt: true,
        items: { select: { id: true } }
      }
    });

    console.log(`Total carts in database: ${carts.length}\n`);

    // Count by status
    const statusCounts = {};
    carts.forEach(c => {
      statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
    });

    console.log('=== Cart Status Distribution ===');
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`${status}: ${count}`);
    });

    console.log('\n=== Recent Carts (Last 30) ===');
    carts.forEach(cart => {
      const now = new Date();
      const hoursSinceCreation = Math.floor((now - new Date(cart.createdAt)) / (1000 * 60 * 60));
      const hoursSinceUpdate = Math.floor((now - new Date(cart.updatedAt)) / (1000 * 60 * 60));
      
      console.log(`\nCart ID: ${cart.id.substring(0, 12)}...`);
      console.log(`  Status: ${cart.status}`);
      console.log(`  Store: ${cart.storeId ? cart.storeId.substring(0, 8) + '...' : 'N/A'}`);
      console.log(`  Items: ${cart.items.length}`);
      console.log(`  Created: ${cart.createdAt.toISOString()} (${hoursSinceCreation}h ago)`);
      console.log(`  Updated: ${cart.updatedAt.toISOString()} (${hoursSinceUpdate}h ago)`);
      console.log(`  Checkout Initiated: ${cart.checkoutInitiatedAt ? cart.checkoutInitiatedAt.toISOString() : 'NO'}`);
      console.log(`  Abandoned: ${cart.abandonedAt ? cart.abandonedAt.toISOString() : 'NO'}`);
      
      // Check if checkout was initiated over 30 mins ago but not abandoned
      if (cart.status === 'CHECKOUT_INITIATED' && cart.checkoutInitiatedAt) {
        const minsSinceCheckout = Math.floor((now - new Date(cart.checkoutInitiatedAt)) / (1000 * 60));
        console.log(`  ⏰ ${minsSinceCheckout} minutes since checkout initiated`);
        if (minsSinceCheckout >= 30) {
          console.log(`  ⚠️ Should be marked ABANDONED (>30 mins)`);
        }
      }
    });

    await prisma.$disconnect();
  } catch (error) {
    console.error('Error:', error);
    await prisma.$disconnect();
  }
}

checkCartStatuses();
