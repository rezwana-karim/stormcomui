/**
 * Setup Cart Recovery Script
 * 
 * 1. Enables VendorRecoveryConfig for the demo store
 * 2. Creates properly abandoned carts (status: ABANDONED) that show in dashboard
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Setting up Cart Recovery...\n');

  // 1. Get the demo store
  const store = await prisma.store.findFirst({
    where: { slug: 'demo-store' },
  });

  if (!store) {
    console.error('❌ Demo store not found! Run: npm run prisma:migrate:dev');
    process.exit(1);
  }

  console.log(`📦 Found store: ${store.name} (${store.id})`);

  // 2. Enable VendorRecoveryConfig
  console.log('\n📝 Enabling Cart Recovery Config...');
  
  const config = await prisma.vendorRecoveryConfig.upsert({
    where: { storeId: store.id },
    create: {
      storeId: store.id,
      isEnabled: true,
      enableMessenger: true,
      enableEmail: true,
      enableSms: false,
      enableRetargeting: true,
      abandonmentDelayMinutes: 30,
      firstReminderDelayMinutes: 60,
      secondReminderDelayMinutes: 1440,
      maxRecoveryAttempts: 2,
      enableDiscount: true,
      discountType: 'PERCENTAGE',
      discountValue: 10,
      discountExpiryHours: 24,
      tokenExpiryHours: 72,
      maxMessagesPerDay: 100,
      maxMessagesPerUser: 2,
      trackPixelEvents: true,
    },
    update: {
      isEnabled: true,
      enableMessenger: true,
      enableEmail: true,
    },
  });

  console.log(`✅ Cart Recovery Enabled! Config ID: ${config.id}`);
  console.log(`   - Abandonment Delay: ${config.abandonmentDelayMinutes} minutes`);
  console.log(`   - Messenger: ${config.enableMessenger ? 'ON' : 'OFF'}`);
  console.log(`   - Email: ${config.enableEmail ? 'ON' : 'OFF'}`);
  console.log(`   - Discount: ${config.enableDiscount ? `${config.discountValue}% OFF` : 'OFF'}`);

  // 3. Get a product for cart items
  const product = await prisma.product.findFirst({
    where: { storeId: store.id, status: 'ACTIVE' },
  });

  if (!product) {
    console.error('❌ No products found! Create products first.');
    process.exit(1);
  }

  console.log(`\n🛍️  Using product: ${product.name} ($${product.price})`);

  // 4. Create abandoned carts with proper ABANDONED status
  console.log('\n🛒 Creating abandoned carts...');

  const customers = [
    { email: 'john.doe@example.com', name: 'John Doe' },
    { email: 'jane.smith@example.com', name: 'Jane Smith' },
    { email: 'bob.wilson@example.com', name: 'Bob Wilson' },
    { email: 'alice.johnson@example.com', name: 'Alice Johnson' },
    { email: 'charlie.brown@example.com', name: 'Charlie Brown' },
  ];

  const createdCarts = [];

  for (const customer of customers) {
    const quantity = Math.floor(Math.random() * 3) + 1; // 1-3 items
    const subtotal = Number(product.price) * quantity;
    
    // Create cart with ABANDONED status
    const cart = await prisma.cart.create({
      data: {
        storeId: store.id,
        sessionId: `abandoned-session-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        email: customer.email,
        status: 'ABANDONED', // Key: Set to ABANDONED so it shows in dashboard
        currency: 'USD',
        totalValue: subtotal,
        subtotal: subtotal,
        checkoutInitiatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        abandonedAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
        items: {
          create: {
            storeId: store.id,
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

    // Create AbandonedCartEvent for this cart
    await prisma.abandonedCartEvent.create({
      data: {
        cartId: cart.id,
        eventType: 'ABANDONED',
      },
    });

    createdCarts.push(cart);
    console.log(`   ✅ Created abandoned cart for ${customer.email} - $${subtotal} (${quantity}x ${product.name})`);
  }

  console.log(`\n🎉 Successfully created ${createdCarts.length} abandoned carts!`);

  // 5. Create some recovery messages for realistic dashboard data
  console.log('\n📧 Creating pending recovery messages...');

  for (const cart of createdCarts.slice(0, 3)) { // First 3 carts
    await prisma.recoveryMessage.create({
      data: {
        storeId: store.id,
        cartId: cart.id,
        channel: 'EMAIL',
        status: 'PENDING',
        scheduledFor: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes from now
        templateId: 'first-reminder',
        sequenceNumber: 1,
      },
    });
  }

  console.log(`   ✅ Created 3 pending recovery messages`);

  // 6. Create recovery analytics for today
  console.log('\n📊 Creating analytics data...');

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await prisma.recoveryAnalytics.upsert({
    where: {
      storeId_date: {
        storeId: store.id,
        date: today,
      },
    },
    create: {
      storeId: store.id,
      date: today,
      abandonedCarts: createdCarts.length,
      totalCarts: createdCarts.length + 10,
      abandonedValue: 350,
      recoveryMessagesSent: 3,
      recoveryMessagesDelivered: 2,
      recoveryClicks: 1,
      recoveryConversions: 1,
      recoveredValue: 70,
      messengerSent: 1,
      messengerClicks: 0,
      messengerConversions: 0,
      emailSent: 2,
      emailClicks: 1,
      emailConversions: 1,
      averageOrderValue: 70,
    },
    update: {
      abandonedCarts: { increment: createdCarts.length },
      recoveryMessagesSent: { increment: 3 },
    },
  });

  console.log(`   ✅ Analytics data created for today`);

  // 7. Summary
  console.log('\n' + '='.repeat(60));
  console.log('✨ CART RECOVERY SETUP COMPLETE!');
  console.log('='.repeat(60));
  console.log('\n📈 Dashboard should now show:');
  console.log(`   - ${createdCarts.length} Active Abandoned Carts`);
  console.log(`   - 3 Pending Recovery Messages`);
  console.log(`   - Recovery analytics for today`);
  console.log('\n🔗 View dashboard at:');
  console.log(`   http://localhost:3000/dashboard/stores/${store.id}/recovery`);
  console.log('\n');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
