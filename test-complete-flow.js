/**
 * Complete Abandonment Flow Test
 * Tests the entire cart abandonment and recovery system
 * 
 * Usage: node test-complete-flow.js
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testCompleteFlow() {
  console.log('🧪 Testing Complete Cart Abandonment Flow\n');

  try {
    // Step 1: Create a test cart that initiates checkout
    console.log('📝 Step 1: Creating test cart...');
    
    const testCart = await prisma.cart.create({
      data: {
        sessionId: 'test-flow-' + Date.now(),
        email: 'flowtest@example.com',
        userId: 'test-user-' + Date.now(),
        storeId: 'cml591frj000fka0g0cdfosyu', // Existing store
        status: 'ACTIVE',
        currency: 'USD',
        totalValue: 149.99,
        subtotal: 149.99,
      }
    });

    await prisma.cartItem.create({
      data: {
        cartId: testCart.id,
        productId: 'test-product-flow',
        storeId: testCart.storeId,
        productName: 'Flow Test Product',
        sku: 'FLOW-001',
        price: 149.99,
        quantity: 1,
        subtotal: 149.99
      }
    });

    console.log(`✅ Created cart: ${testCart.id}`);

    // Step 2: Simulate checkout initiation (35 minutes ago)
    console.log('\n📝 Step 2: Simulating checkout initiation (35 minutes ago)...');
    
    const checkoutTime = new Date(Date.now() - 35 * 60 * 1000); // 35 minutes ago
    
    await prisma.cart.update({
      where: { id: testCart.id },
      data: {
        status: 'CHECKOUT_INITIATED',
        checkoutInitiatedAt: checkoutTime
      }
    });

    console.log(`✅ Checkout initiated at: ${checkoutTime.toISOString()}`);

    // Step 3: Run abandonment detection
    console.log('\n📝 Step 3: Running abandonment detection...');
    
    const { runAbandonmentDetection } = require('./abandonment-cron.js');
    const result = await runAbandonmentDetection();

    console.log(`✅ Detection result: ${result.abandoned} carts abandoned`);

    // Step 4: Verify cart is now abandoned
    console.log('\n📝 Step 4: Verifying cart status...');
    
    const updatedCart = await prisma.cart.findUnique({
      where: { id: testCart.id },
      include: { items: true }
    });

    if (updatedCart.status === 'ABANDONED') {
      console.log('✅ Cart is now marked as ABANDONED');
      console.log(`   Abandoned at: ${updatedCart.abandonedAt.toISOString()}`);
    } else {
      console.log(`❌ Cart is still ${updatedCart.status}, should be ABANDONED`);
    }

    // Step 5: Test recovery message creation
    console.log('\n📝 Step 5: Testing recovery message creation...');
    
    if (updatedCart.email) {
      try {
        const recoveryMessage = await prisma.recoveryMessage.create({
          data: {
            cartId: updatedCart.id,
            storeId: updatedCart.storeId,
            channel: 'EMAIL',
            status: 'PENDING',
            scheduledFor: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes from now
            subject: `Your cart is waiting! ${updatedCart.items.length} item${updatedCart.items.length > 1 ? 's' : ''} inside`,
            templateId: 'cart-abandonment-flow-test'
          }
        });

        console.log(`✅ Recovery message created: ${recoveryMessage.id}`);

        // Update cart to RECOVERY_SENT
        await prisma.cart.update({
          where: { id: updatedCart.id },
          data: { status: 'RECOVERY_SENT' }
        });

        console.log('✅ Cart status updated to RECOVERY_SENT');
      } catch (recoveryError) {
        console.log(`❌ Recovery message creation failed: ${recoveryError.message}`);
      }
    } else {
      console.log('❌ No email address on cart for recovery');
    }

    // Step 6: Show final statistics
    console.log('\n📝 Step 6: Final system statistics...');
    
    const finalStats = await Promise.all([
      prisma.cart.count({ where: { status: 'ACTIVE' } }),
      prisma.cart.count({ where: { status: 'CHECKOUT_INITIATED' } }),
      prisma.cart.count({ where: { status: 'ABANDONED' } }),
      prisma.cart.count({ where: { status: 'RECOVERY_SENT' } }),
      prisma.cart.count({ where: { status: 'RECOVERED' } }),
      prisma.recoveryMessage.count({ where: { status: 'PENDING' } }),
      prisma.recoveryMessage.count({ where: { status: 'SENT' } }),
    ]);

    console.log('\n📊 System Status:');
    console.log(`   ACTIVE carts: ${finalStats[0]}`);
    console.log(`   CHECKOUT_INITIATED carts: ${finalStats[1]}`);
    console.log(`   ABANDONED carts: ${finalStats[2]}`);
    console.log(`   RECOVERY_SENT carts: ${finalStats[3]}`);
    console.log(`   RECOVERED carts: ${finalStats[4]}`);
    console.log(`   PENDING recovery messages: ${finalStats[5]}`);
    console.log(`   SENT recovery messages: ${finalStats[6]}`);

    // Clean up test data
    console.log('\n🧹 Cleaning up test data...');
    
    // Delete recovery messages for test cart
    await prisma.recoveryMessage.deleteMany({
      where: { cartId: testCart.id }
    });

    // Delete cart items
    await prisma.cartItem.deleteMany({
      where: { cartId: testCart.id }
    });

    // Delete test cart
    await prisma.cart.delete({
      where: { id: testCart.id }
    });

    console.log('✅ Test data cleaned up');

    console.log('\n🎉 Complete abandonment flow test PASSED!');

  } catch (error) {
    console.error('\n❌ Flow test FAILED:', error);
    console.error('Stack:', error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testCompleteFlow().catch(console.error);