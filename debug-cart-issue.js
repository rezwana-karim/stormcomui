/**
 * Debug Cart Detection Issue
 * 
 * Check why the cart you just created isn't being detected as abandoned.
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('\n=== DEBUGGING CART DETECTION ===\n');
  
  // Get the most recent carts
  const recentCarts = await prisma.cart.findMany({
    orderBy: { updatedAt: 'desc' },
    take: 10,
    select: {
      id: true,
      status: true,
      email: true,
      totalValue: true,
      createdAt: true,
      updatedAt: true,
      checkoutInitiatedAt: true,
      abandonedAt: true,
      _count: {
        select: { items: true }
      }
    }
  });
  
  console.log(`Found ${recentCarts.length} recent carts:\n`);
  
  if (recentCarts.length === 0) {
    console.log('❌ NO CARTS FOUND AT ALL');
    console.log('\nPossible reasons:');
    console.log('1. Cart was not saved to database (check AddToCartButton API calls)');
    console.log('2. Different storeId being used');
    console.log('3. Database connection issue');
    return;
  }
  
  const now = new Date();
  
  recentCarts.forEach((cart, i) => {
    console.log(`${i + 1}. Cart ${cart.id.substring(0, 8)}...`);
    console.log(`   Status: ${cart.status}`);
    console.log(`   Items: ${cart._count.items}`);
    console.log(`   Email: ${cart.email || 'None'}`);
    console.log(`   Total: $${cart.totalValue?.toFixed(2) || '0.00'}`);
    console.log(`   Created: ${cart.createdAt.toISOString()}`);
    console.log(`   Updated: ${cart.updatedAt.toISOString()}`);
    
    // Check timing
    const minutesSinceUpdate = Math.floor((now - cart.updatedAt) / 1000 / 60);
    console.log(`   Last activity: ${minutesSinceUpdate} minutes ago`);
    
    if (cart.checkoutInitiatedAt) {
      const minutesSinceCheckout = Math.floor((now - cart.checkoutInitiatedAt) / 1000 / 60);
      console.log(`   Checkout initiated: ${cart.checkoutInitiatedAt.toISOString()}`);
      console.log(`   Time since checkout: ${minutesSinceCheckout} minutes`);
    } else {
      console.log(`   ⚠️  Checkout NOT initiated (checkoutInitiatedAt is NULL)`);
    }
    
    if (cart.abandonedAt) {
      console.log(`   Abandoned: ${cart.abandonedAt.toISOString()}`);
    } else {
      console.log(`   ⚠️  Not marked as abandoned yet (abandonedAt is NULL)`);
    }
    
    console.log();
  });
  
  // Check recovery config
  console.log('=== RECOVERY CONFIGURATION ===\n');
  
  const config = await prisma.vendorRecoveryConfig.findFirst();
  
  if (!config) {
    console.log('❌ NO RECOVERY CONFIG FOUND');
    return;
  }
  
  console.log(`Store ID: ${config.storeId}`);
  console.log(`Recovery enabled: ${config.isEnabled ? '✅' : '❌'}`);
  console.log(`Abandonment delay: ${config.abandonmentDelayMinutes} minutes`);
  console.log();
  
  // Diagnose the most recent cart
  if (recentCarts.length > 0) {
    const latestCart = recentCarts[0];
    console.log('=== DIAGNOSIS FOR YOUR CART ===\n');
    
    if (latestCart.status === 'ACTIVE') {
      console.log('❌ ISSUE: Cart status is still ACTIVE');
      console.log('\nReasons:');
      console.log('1. You did NOT click the "Proceed to Checkout" button');
      console.log('   → Without clicking checkout, cart stays ACTIVE forever');
      console.log('2. Checkout page did not call /api/cart/initiate-checkout');
      console.log('   → Check browser console for errors');
      console.log('\nFix: Go back to cart page and click "Proceed to Checkout"');
    }
    else if (latestCart.status === 'CHECKOUT_INITIATED' && !latestCart.abandonedAt) {
      const minutesSinceCheckout = latestCart.checkoutInitiatedAt 
        ? Math.floor((now - latestCart.checkoutInitiatedAt) / 1000 / 60)
        : 0;
      
      console.log(`⏳ WAITING: Cart is CHECKOUT_INITIATED but not abandoned yet`);
      console.log(`\nTime since checkout: ${minutesSinceCheckout} minutes`);
      console.log(`Abandonment delay: ${config.abandonmentDelayMinutes} minutes`);
      console.log(`Time remaining: ${config.abandonmentDelayMinutes - minutesSinceCheckout} minutes`);
      
      if (minutesSinceCheckout >= config.abandonmentDelayMinutes) {
        console.log('\n❌ ISSUE: Enough time has passed but cart not marked as ABANDONED');
        console.log('Reason: Detection cron job has not run');
        console.log('Fix: Manually run detection job:');
        console.log('     node trigger-detect-abandoned.js');
      } else {
        console.log('\n✅ NORMAL: Wait for the abandonment delay to pass');
        console.log('Then run: node trigger-detect-abandoned.js');
        console.log('Or wait for the cron job to run automatically');
      }
    }
    else if (latestCart.status === 'ABANDONED') {
      console.log('✅ Cart is correctly marked as ABANDONED');
      console.log('Dashboard should show this cart immediately');
      console.log('\nIf dashboard not showing:');
      console.log('1. Refresh the browser page (Ctrl+R or F5)');
      console.log('2. Check if you\'re looking at the correct store');
      console.log('3. Check browser console for API errors');
    }
  }
}

main()
  .catch((error) => {
    console.error('Error:', error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
