/**
 * Create Test Cart for Abandonment
 * Creates a cart stuck in CHECKOUT_INITIATED for testing
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createTestCart() {
  console.log('🛒 Creating test cart for abandonment testing...\n');

  try {
    // Create a cart that looks like it was initiated 45 minutes ago (should be abandoned)
    const fortyFiveMinutesAgo = new Date(Date.now() - 45 * 60 * 1000);
    
    const cart = await prisma.cart.create({
      data: {
        sessionId: 'test-session-' + Date.now(),
        email: 'test@example.com',
        storeId: 'cml591frj000fka0g0cdfosyu', // Use existing store ID
        status: 'CHECKOUT_INITIATED',
        checkoutInitiatedAt: fortyFiveMinutesAgo,
        currency: 'USD',
        totalValue: 99.99,
        subtotal: 99.99,
        createdAt: new Date(Date.now() - 50 * 60 * 1000), // Created 50 minutes ago
        updatedAt: fortyFiveMinutesAgo
      }
    });

    // Add a test item to the cart
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId: 'test-product-' + Date.now(),
        storeId: cart.storeId,
        productName: 'Test Product',
        sku: 'TEST-001',
        price: 99.99,
        quantity: 1,
        subtotal: 99.99
      }
    });

    console.log(`✅ Created test cart: ${cart.id}`);
    console.log(`   Session: ${cart.sessionId}`);
    console.log(`   Status: ${cart.status}`);
    console.log(`   Email: ${cart.email}`);
    console.log(`   Value: $${cart.totalValue}`);
    console.log(`   Checkout initiated: ${cart.checkoutInitiatedAt?.toISOString()}`);
    console.log(`   Minutes ago: ${Math.floor((Date.now() - cart.checkoutInitiatedAt.getTime()) / (1000 * 60))}`);
    console.log('\n🎯 This cart should be detected as abandoned (>30 minutes old)');

    return cart;

  } catch (error) {
    console.error('❌ Error creating test cart:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  createTestCart().catch(console.error);
}

module.exports = { createTestCart };