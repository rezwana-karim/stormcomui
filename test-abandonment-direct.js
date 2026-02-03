/**
 * Direct Abandonment Detection Test
 * Tests the abandonment service directly without going through API
 * 
 * Usage: node test-abandonment-direct.js
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testAbandonmentDetection() {
  console.log('🔍 Testing abandonment detection directly...\n');

  try {
    // First, let's see what carts we have
    const carts = await prisma.cart.findMany({
      where: {
        status: {
          in: ['ACTIVE', 'CHECKOUT_INITIATED']
        }
      },
      select: {
        id: true,
        status: true,
        checkoutInitiatedAt: true,
        storeId: true,
        sessionId: true,
        totalValue: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: {
        checkoutInitiatedAt: 'desc'
      }
    });

    console.log(`📊 Found ${carts.length} non-abandoned carts:`);
    console.log('─'.repeat(80));

    for (const cart of carts) {
      const now = new Date();
      const checkoutTime = cart.checkoutInitiatedAt;
      const minutesSinceCheckout = checkoutTime 
        ? Math.floor((now.getTime() - checkoutTime.getTime()) / (1000 * 60))
        : null;

      console.log(`Cart: ${cart.id}`);
      console.log(`  Status: ${cart.status}`);
      console.log(`  Store: ${cart.storeId}`);
      console.log(`  Session: ${cart.sessionId}`);
      console.log(`  Value: $${cart.totalValue}`);
      console.log(`  Checkout started: ${checkoutTime ? checkoutTime.toISOString() : 'Never'}`);
      console.log(`  Minutes since checkout: ${minutesSinceCheckout || 'N/A'}`);
      console.log(`  Should be abandoned: ${minutesSinceCheckout && minutesSinceCheckout > 30 ? '✅ YES' : '❌ NO'}`);
      console.log('');
    }

    // Now let's manually trigger abandonment for carts that should be abandoned
    console.log('\n🏃 Manually marking abandoned carts...');
    
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    
    const cartsToAbandon = await prisma.cart.findMany({
      where: {
        status: 'CHECKOUT_INITIATED',
        checkoutInitiatedAt: {
          lt: thirtyMinutesAgo
        }
      },
      include: {
        items: true
      }
    });

    console.log(`Found ${cartsToAbandon.length} carts to mark as abandoned:`);

    for (const cart of cartsToAbandon) {
      try {
        console.log(`\nMarking cart ${cart.id} as abandoned...`);
        
        const updated = await prisma.cart.update({
          where: { id: cart.id },
          data: {
            status: 'ABANDONED',
            abandonedAt: new Date()
          }
        });

        console.log(`✅ Successfully marked cart ${cart.id} as abandoned`);
        
        // Log the abandonment event
        await prisma.cartEvent.create({
          data: {
            cartId: cart.id,
            type: 'ABANDONED',
            metadata: {
              reason: 'checkout_timeout',
              timeoutMinutes: Math.floor((Date.now() - cart.checkoutInitiatedAt.getTime()) / (1000 * 60)),
              itemCount: cart.items.length,
              totalValue: cart.totalValue
            }
          }
        });

        console.log(`📝 Logged abandonment event for cart ${cart.id}`);

      } catch (error) {
        console.error(`❌ Error marking cart ${cart.id} as abandoned:`, error.message);
      }
    }

    console.log('\n✅ Abandonment detection test complete!');
    
    // Show final stats
    const finalCounts = await Promise.all([
      prisma.cart.count({ where: { status: 'ACTIVE' } }),
      prisma.cart.count({ where: { status: 'CHECKOUT_INITIATED' } }),
      prisma.cart.count({ where: { status: 'ABANDONED' } }),
      prisma.cart.count({ where: { status: 'RECOVERED' } }),
    ]);

    console.log('\n📊 Final cart status counts:');
    console.log(`   ACTIVE: ${finalCounts[0]}`);
    console.log(`   CHECKOUT_INITIATED: ${finalCounts[1]}`);
    console.log(`   ABANDONED: ${finalCounts[2]}`);
    console.log(`   RECOVERED: ${finalCounts[3]}`);

  } catch (error) {
    console.error('❌ Error during abandonment detection test:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testAbandonmentDetection().catch(console.error);