const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAbandonedCarts() {
  try {
    console.log('Checking for abandoned carts that are not being updated...\n');
    
    // Get all ABANDONED carts
    const abandonedCarts = await prisma.cart.findMany({
      where: {
        status: 'ABANDONED'
      },
      orderBy: {
        updatedAt: 'desc'
      },
      include: {
        items: {
          select: { id: true }
        }
      }
    });

    console.log(`Total ABANDONED carts found: ${abandonedCarts.length}\n`);
    
    if (abandonedCarts.length === 0) {
      console.log('No abandoned carts found in database.');
      return;
    }

    // Check carts that have not been updated after being marked as abandoned
    const now = new Date();
    let problemCarts = [];
    
    abandonedCarts.forEach(cart => {
      const timeSinceCreation = now - new Date(cart.createdAt);
      const timeSinceUpdate = now - new Date(cart.updatedAt);
      const timeSinceAbandoned = cart.abandonedAt ? (now - new Date(cart.abandonedAt)) : null;
      
      const hoursSinceCreation = Math.floor(timeSinceCreation / (1000 * 60 * 60));
      const hoursSinceUpdate = Math.floor(timeSinceUpdate / (1000 * 60 * 60));
      const hoursSinceAbandoned = timeSinceAbandoned ? Math.floor(timeSinceAbandoned / (1000 * 60 * 60)) : null;
      
      // Check if updatedAt is same as createdAt (cart never updated after creation)
      const isStuck = cart.createdAt.getTime() === cart.updatedAt.getTime();
      
      // Check if abandonedAt is set but cart hasn't been updated since
      const notUpdatedSinceAbandonment = cart.abandonedAt && 
        cart.updatedAt.getTime() <= cart.abandonedAt.getTime();
      
      console.log(`Cart ID: ${cart.id.substring(0, 12)}...`);
      console.log(`  Store: ${cart.storeId ? cart.storeId.substring(0, 8) : 'Multi-vendor'}`);
      console.log(`  Status: ${cart.status}`);
      console.log(`  Items: ${cart.items.length}`);
      console.log(`  User: ${cart.userId ? cart.userId.substring(0, 8) : 'N/A'}`);
      console.log(`  Session: ${cart.sessionId ? cart.sessionId.substring(0, 8) : 'N/A'}`);
      console.log(`  Created: ${cart.createdAt.toISOString()} (${hoursSinceCreation}h ago)`);
      console.log(`  Updated: ${cart.updatedAt.toISOString()} (${hoursSinceUpdate}h ago)`);
      console.log(`  Abandoned: ${cart.abandonedAt ? cart.abandonedAt.toISOString() : 'NOT SET'} ${hoursSinceAbandoned ? `(${hoursSinceAbandoned}h ago)` : ''}`);
      console.log(`  Checkout Initiated: ${cart.checkoutInitiatedAt ? cart.checkoutInitiatedAt.toISOString() : 'N/A'}`);
      console.log(`  Is Stuck (never updated): ${isStuck ? 'YES ⚠️' : 'NO'}`);
      console.log(`  Not updated since abandonment: ${notUpdatedSinceAbandonment ? 'YES ⚠️' : 'NO'}`);
      
      if (isStuck || notUpdatedSinceAbandonment) {
        problemCarts.push({
          id: cart.id,
          storeId: cart.storeId,
          createdAt: cart.createdAt,
          updatedAt: cart.updatedAt,
          abandonedAt: cart.abandonedAt,
          isStuck,
          notUpdatedSinceAbandonment
        });
      }
      
      console.log('---\n');
    });

    console.log(`\n=== SUMMARY ===`);
    console.log(`Total abandoned carts: ${abandonedCarts.length}`);
    console.log(`Problem carts (not updating): ${problemCarts.length}`);
    
    if (problemCarts.length > 0) {
      console.log('\n=== PROBLEM CARTS DETAILS ===');
      problemCarts.forEach(cart => {
        console.log(`Cart ${cart.id.substring(0, 12)}: Store ${cart.storeId ? cart.storeId.substring(0, 8) : 'N/A'}`);
        console.log(`  Issue: ${cart.isStuck ? 'Never updated since creation' : 'Not updated since abandonment'}`);
      });
      
      // Check for recovery messages
      console.log('\n=== CHECKING RECOVERY MESSAGES ===');
      for (const cart of problemCarts) {
        const messages = await prisma.recoveryMessage.findMany({
          where: { cartId: cart.id },
          orderBy: { createdAt: 'desc' }
        });
        
        console.log(`Cart ${cart.id.substring(0, 12)}: ${messages.length} recovery messages`);
        if (messages.length > 0) {
          messages.forEach(msg => {
            console.log(`  - ${msg.channel}: ${msg.status} at ${msg.createdAt.toISOString()}`);
          });
        }
      }
    }

  } catch (error) {
    console.error('Error checking abandoned carts:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAbandonedCarts();
