/**
 * Test Checkout Initiate API
 * 
 * This script tests the checkout initiation for your current cart.
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('\n=== TESTING CHECKOUT INITIATE ===\n');
  
  // Find your active cart (the one with 2 items, $999.82)
  const activeCarts = await prisma.cart.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      sessionId: true,
      userId: true,
      storeId: true,
      status: true,
      totalValue: true,
      checkoutInitiatedAt: true,
      _count: { select: { items: true } }
    }
  });
  
  console.log(`Found ${activeCarts.length} ACTIVE carts:\n`);
  
  if (activeCarts.length === 0) {
    console.log('❌ No active carts found');
    console.log('All your carts are either CHECKOUT_INITIATED or ABANDONED');
    return;
  }
  
  activeCarts.forEach((cart, i) => {
    console.log(`${i + 1}. Cart ${cart.id.substring(0, 12)}...`);
    console.log(`   Store: ${cart.storeId}`);
    console.log(`   Status: ${cart.status}`);
    console.log(`   Items: ${cart._count.items}`);
    console.log(`   Value: $${cart.totalValue}`);
    console.log(`   Session ID: ${cart.sessionId || 'NONE'}`);
    console.log(`   User ID: ${cart.userId || 'GUEST'}`);
    console.log(`   Checkout Initiated: ${cart.checkoutInitiatedAt || 'NO'}`);
    console.log();
  });
  
  // Check if any cart can be initiated
  const cartToInitiate = activeCarts.find(c => c._count.items > 0);
  
  if (!cartToInitiate) {
    console.log('❌ No carts with items found');
    return;
  }
  
  console.log('=== SIMULATING CHECKOUT INITIATE ===\n');
  
  console.log(`Cart ID: ${cartToInitiate.id}`);
  
  if (!cartToInitiate.sessionId) {
    console.log('\n⚠️  WARNING: Cart has NO sessionId!');
    console.log('This means the cart was created without a session cookie.');
    console.log('\nPossible causes:');
    console.log('1. Cart created by API test (not through browser)');
    console.log('2. Cookies disabled in browser');
    console.log('3. Different domain/port between frontend and API');
    console.log('\nThe /api/cart/checkout/initiate endpoint requires a sessionId cookie.');
    console.log('Without it, the API will return "No cart session found"');
    
    // Try to manually initiate it anyway
    console.log('\n=== MANUALLY INITIATING CHECKOUT ===');
    console.log('(Bypassing session check for testing)\n');
    
    const updated = await prisma.cart.update({
      where: { id: cartToInitiate.id },
      data: {
        status: 'CHECKOUT_INITIATED',
        checkoutInitiatedAt: new Date(),
      }
    });
    
    console.log(`✅ Cart manually marked as CHECKOUT_INITIATED`);
    console.log(`   checkoutInitiatedAt: ${updated.checkoutInitiatedAt?.toISOString()}`);
    console.log('\nNow wait 11 minutes and run: node trigger-detect-abandoned.js');
    
  } else {
    console.log(`\nSession ID exists: ${cartToInitiate.sessionId}`);
    console.log('\nTo test the API endpoint:');
    console.log(`\ncurl -X POST http://localhost:3001/api/cart/checkout/initiate \\`);
    console.log(`  -H "Cookie: cart_session_id=${cartToInitiate.sessionId}" \\`);
    console.log(`  -H "Content-Type: application/json"`);
  }
}

main()
  .catch((error) => {
    console.error('Error:', error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
