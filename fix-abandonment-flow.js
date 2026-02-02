/**
 * Fix Abandonment Flow Script
 * 
 * 1. Mark existing ACTIVE carts as CHECKOUT_INITIATED (so they can be abandoned)
 * 2. Create new carts that will naturally abandon after 30 minutes
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🔧 Fixing cart abandonment flow...\n');

  // 1. Get demo store ACTIVE carts (from your storefront testing)
  const activeCarts = await prisma.cart.findMany({
    where: {
      storeId: 'cmktft3xt000eka5kmwib7hkc',
      status: 'ACTIVE',
    },
    include: { items: true },
  });

  console.log(`📦 Found ${activeCarts.length} ACTIVE carts from your demo store testing\n`);

  // 2. Update ACTIVE carts to simulate checkout initiation
  if (activeCarts.length > 0) {
    console.log('🚀 Converting ACTIVE carts to CHECKOUT_INITIATED...');
    
    for (const cart of activeCarts) {
      // Set checkout initiated 35 minutes ago (past the 30 min threshold)
      const checkoutTime = new Date(Date.now() - 35 * 60 * 1000);
      
      const updated = await prisma.cart.update({
        where: { id: cart.id },
        data: {
          status: 'CHECKOUT_INITIATED',
          checkoutInitiatedAt: checkoutTime,
          updatedAt: checkoutTime,
        },
      });

      console.log(`   ✅ Cart ${cart.sessionId}: $${cart.totalValue} → CHECKOUT_INITIATED`);
    }

    console.log(`\n🎯 Updated ${activeCarts.length} carts to CHECKOUT_INITIATED status`);
  }

  // 3. Manually mark old CHECKOUT_INITIATED carts as ABANDONED
  console.log('\n🔧 Manually marking old CHECKOUT_INITIATED carts as ABANDONED...');
  
  const oldCheckoutCarts = await prisma.cart.findMany({
    where: {
      storeId: 'cmktft3xt000eka5kmwib7hkc',
      status: 'CHECKOUT_INITIATED',
      checkoutInitiatedAt: {
        lt: new Date(Date.now() - 30 * 60 * 1000), // older than 30 minutes
      },
    },
  });

  console.log(`   Found ${oldCheckoutCarts.length} old CHECKOUT_INITIATED carts to abandon`);

  for (const cart of oldCheckoutCarts) {
    await prisma.cart.update({
      where: { id: cart.id },
      data: {
        status: 'ABANDONED',
        abandonedAt: new Date(),
      },
    });

    // Create abandoned cart event
    await prisma.abandonedCartEvent.create({
      data: {
        cartId: cart.id,
        eventType: 'ABANDONED',
      },
    });

    console.log(`   ✅ Manually abandoned cart ${cart.sessionId}: $${cart.totalValue}`);
  }

  // 4. Create a fresh cart that will naturally abandon (for testing the flow)
  console.log('\n🆕 Creating a fresh cart for natural abandonment...');
  
  const product = await prisma.product.findFirst({
    where: { storeId: 'cmktft3xt000eka5kmwib7hkc', status: 'ACTIVE' },
  });

  if (product) {
    const quantity = 1;
    const subtotal = Number(product.price) * quantity;
    
    const newCart = await prisma.cart.create({
      data: {
        storeId: 'cmktft3xt000eka5kmwib7hkc',
        sessionId: `demo-test-${Date.now()}`,
        email: 'demo-user@example.com',
        status: 'CHECKOUT_INITIATED',
        currency: 'USD',
        totalValue: subtotal,
        subtotal: subtotal,
        checkoutInitiatedAt: new Date(Date.now() - 31 * 60 * 1000), // 31 minutes ago
        items: {
          create: {
            storeId: 'cmktft3xt000eka5kmwib7hkc',
            productId: product.id,
            productName: product.name,
            sku: product.sku || `SKU-${product.id.slice(0, 8)}`,
            quantity,
            price: Number(product.price),
            subtotal,
          },
        },
      },
      include: { items: true },
    });

    // This cart should be detected as abandoned in next abandonment check
    console.log(`   ✅ Created checkout cart: ${newCart.sessionId} ($${newCart.totalValue})`);
    console.log(`   ⏳ This cart will be marked ABANDONED on next abandonment detection run`);
  }

  // 5. Summary
  console.log('\n' + '='.repeat(60));
  console.log('✨ ABANDONMENT FLOW FIXED!');
  console.log('='.repeat(60));
  
  const finalAbandonedCount = await prisma.cart.count({
    where: { 
      storeId: 'cmktft3xt000eka5kmwib7hkc', 
      status: 'ABANDONED' 
    },
  });

  console.log(`\n📈 Current abandoned carts: ${finalAbandonedCount}`);
  console.log('\n🔗 Check dashboard at:');
  console.log(`   http://localhost:3000/dashboard/stores/cmktft3xt000eka5kmwib7hkc/recovery`);
  console.log('\n💡 Next time you test:');
  console.log('   1. Add to cart → Status: ACTIVE');
  console.log('   2. Click "Checkout" → Status: CHECKOUT_INITIATED');
  console.log('   3. Wait 30+ min OR run abandonment detection → Status: ABANDONED');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });