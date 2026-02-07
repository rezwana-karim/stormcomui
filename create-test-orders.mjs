import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Creating test orders for invoice button testing...\n');

  // Get first store
  const store = await prisma.store.findFirst({
    include: {
      Organization: true,
    },
  });

  if (!store) {
    console.error('❌ No store found! Please create a store first.');
    console.log('   Run: npx prisma studio');
    console.log('   Then create a Store record');
    return;
  }

  console.log(`📦 Using store: ${store.name}`);

  // Get first user
  const user = await prisma.user.findFirst();
  if (!user) {
    console.error('❌ No user found!');
    return;
  }

  console.log(`👤 Using user: ${user.email || 'Unknown'}`);

  // Create or get test customer
  const customer = await prisma.customer.upsert({
    where: { 
      storeId_email: {
        storeId: store.id,
        email: 'test.customer@example.com',
      },
    },
    update: {},
    create: {
      id: `cust-test-${Date.now()}`,
      email: 'test.customer@example.com',
      firstName: 'Test',
      lastName: 'Customer',
      phone: '+1234567890',
      storeId: store.id,
      updatedAt: new Date(),
    },
  });

  console.log(`👥 Customer: ${customer.name} (${customer.email})`);

  // Create 3 test orders
  const orders = [];
  for (let i = 1; i <= 3; i++) {
    const orderNumber = `ORD-TEST-${Date.now()}-${i}`;
    const subtotal = Math.floor(Math.random() * 20000) + 5000; // $50-$250
    const tax = Math.floor(subtotal * 0.08); // 8% tax
    const total = subtotal + tax;
    
    const statuses = ['PAID', 'PAID', 'PROCESSING'];
    const status = statuses[i - 1];

    const order = await prisma.order.create({
      data: {
        orderNumber,
        storeId: store.id,
        customerId: customer.id,
        userId: user.id,
        organizationId: store.organizationId,
        subtotal,
        tax,
        total,
        status,
        paymentStatus: status === 'PAID' ? 'PAID' : 'PENDING',
        paymentMethod: 'CASH',
        items: {
          create: [
            {
              productId: `test-product-${i}-1`,
              name: `Test Product ${i}A`,
              sku: `TEST-${i}A-001`,
              quantity: 1,
              price: Math.floor(subtotal / 2),
              total: Math.floor(subtotal / 2),
              organizationId: store.organizationId,
            },
            {
              productId: `test-product-${i}-2`,
              name: `Test Product ${i}B`,
              sku: `TEST-${i}B-002`,
              quantity: 1,
              price: Math.ceil(subtotal / 2),
              total: Math.ceil(subtotal / 2),
              organizationId: store.organizationId,
            },
          ],
        },
      },
      include: {
        items: true,
        customer: true,
      },
    });

    orders.push(order);
    console.log(`\n✅ Order ${i} created:`);
    console.log(`   Order #: ${order.orderNumber}`);
    console.log(`   Total: $${(order.total / 100).toFixed(2)}`);
    console.log(`   Status: ${order.status}`);
    console.log(`   Items: ${order.items.length}`);
  }

  console.log('\n' + '='.repeat(70));
  console.log('🎉 SUCCESS! Test orders created.\n');
  console.log('📋 Summary:');
  console.log(`   Store: ${store.name}`);
  console.log(`   Orders created: ${orders.length}`);
  console.log(`   Total value: $${(orders.reduce((sum, o) => sum + o.total, 0) / 100).toFixed(2)}`);
  console.log('\n🎯 Next Steps:');
  console.log('   1. Go to: http://localhost:3000/dashboard/orders');
  console.log(`   2. Select store: "${store.name}"`);
  console.log('   3. You will see 3 orders with [Invoice] buttons!');
  console.log('   4. Click any [Invoice] button to download PDF\n');
  console.log('💡 The invoice button is now VISIBLE in the Actions column.');
  console.log('   No need to click the ⋮ menu - it\'s right there!\n');
}

main()
  .catch((error) => {
    console.error('\n❌ Error creating test orders:');
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
