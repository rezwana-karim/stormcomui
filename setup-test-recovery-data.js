/**
 * Setup Test Data for Recovery System
 * 
 * Creates abandoned carts with proper data for testing recovery.
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function setupTestData() {
  try {
    console.log('=== Setting Up Test Data for Recovery ===\n');

    // Get the first store
    const store = await prisma.store.findFirst({
      select: { id: true, name: true, slug: true }
    });

    if (!store) {
      console.error('❌ No store found. Create a store first.');
      return;
    }

    console.log(`Using store: ${store.name} (${store.id})\n`);

    // Create test abandoned carts
    const numCarts = 5;
    console.log(`Creating ${numCarts} test abandoned carts...`);

    for (let i = 1; i <= numCarts; i++) {
      // Generate a unique session ID
      const sessionId = `test-session-${Date.now()}-${i}`;
      
      // Create cart with ABANDONED status and checkoutInitiatedAt set
      // Set checkoutInitiatedAt to past time so it's eligible for recovery
      const checkoutTime = new Date(Date.now() - (i * 15 * 60 * 1000)); // i * 15 minutes ago
      
      const cart = await prisma.cart.create({
        data: {
          storeId: store.id,
          sessionId: sessionId,
          status: 'ABANDONED',
          totalAmount: 100 + (i * 10), // $100, $110, $120, etc.
          checkoutInitiatedAt: checkoutTime,
          // Optional: add email for email recovery testing
          email: `test-user-${i}@example.com`,
          // Add some metadata
          metadata: {
            testCart: true,
            createdBy: 'setup-test-data script',
          },
          items: {
            create: [
              {
                productName: `Test Product ${i}`,
                quantity: 1 + i,
                price: 50,
                totalPrice: 50 * (1 + i),
              }
            ]
          }
        },
        include: {
          items: true
        }
      });

      console.log(`✅ Created cart ${i}: ${cart.id} (${cart.email}) - $${cart.totalAmount}`);
      console.log(`   Checkout initiated: ${checkoutTime.toLocaleString()}`);
      console.log(`   Time since checkout: ${Math.round((Date.now() - checkoutTime.getTime()) / 60000)} minutes`);
    }

    console.log(`\n✅ Successfully created ${numCarts} test abandoned carts!`);
    
    // Show recovery config status
    const config = await prisma.vendorRecoveryConfig.findUnique({
      where: { storeId: store.id }
    });

    console.log('\n=== Current Recovery Configuration ===');
    if (config) {
      console.log(`Enabled: ${config.isEnabled ? '✅' : '❌'}`);
      console.log(`Email: ${config.enableEmail ? '✅' : '❌'}`);
      console.log(`Messenger: ${config.enableMessenger ? '✅' : '❌'}`);
      console.log(`First reminder delay: ${config.firstReminderDelayMinutes} minutes`);
      console.log(`Second reminder delay: ${config.secondReminderDelayMinutes} minutes`);
      
      console.log('\n📝 NOTE: Email recovery is enabled but NOT YET IMPLEMENTED in code.');
      console.log('   The system currently only supports Messenger recovery.');
      console.log('   To test recovery, you need to either:');
      console.log('   1. Implement email recovery service (recommended)');
      console.log('   2. Enable Messenger and add messengerPsid to carts');
    } else {
      console.log('❌ No recovery configuration found for this store.');
      console.log('   Go to Dashboard → Store → Recovery to configure it.');
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

setupTestData();
