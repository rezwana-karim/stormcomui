import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Creating test orders for invoice button testing...\n');

  // Get first store
  const store = await prisma.store.findFirst();

  if (!store) {
    console.error('❌ No store found! Please create a store first.');
    console.log('   Run: npx prisma studio');
    console.log('   Then create a Store record');
    return;
  }

  console.log(`📦 Using store: ${store.name}`);

  // Create or get test customer
  let customer;
  try {
    customer = await prisma.customer.upsert({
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
   console.log(`👥 Customer: ${customer.firstName} ${customer.lastName} (${customer.email})`);
  } catch (error) {
    console.error('❌ Error creating customer:', error.message);
    return;
  }

  // Create 3 test orders
  const orders = [];
  for (let i = 1; i <= 3; i++) {
    const timestamp = Date.now() + i;
    const orderNumber = `ORD-TEST-${timestamp}`;
    const subtotal = Math.floor(Math.random() * 20000) + 5000; // $50-$250
    const taxAmount = Math.floor(subtotal * 0.08); // 8% tax
    const totalAmount = subtotal + taxAmount;
    
    const statuses = ['PAID', 'PAID', 'PROCESSING'];
    const status = statuses[i - 1];

    try {
      const order = await prisma.order.create({
        data: {
          id: `ord-test-${timestamp}`,
          orderNumber,
          storeId: store.id,
          customerId: customer.id,
          subtotal,
          taxAmount,
          totalAmount,
          status,
          paymentStatus: status === 'PAID' ? 'PAID' : 'PENDING',
          paymentMethod: 'CASH_ON_DELIVERY',
          customerEmail: customer.email,
          customerName: `${customer.firstName} ${customer.lastName}`,
          customerPhone: customer.phone || '',
          updatedAt: new Date(),
          OrderItem: {
            create: [
              {
                id: `item-test-${timestamp}-1`,
                productName: `Test Product ${i}A`,
                sku: `TEST-${i}A-001`,
                quantity: 1,
                price: Math.floor(subtotal / 2),
                subtotal: Math.floor(subtotal / 2),
                totalAmount: Math.floor(subtotal / 2),
                updatedAt: new Date(),
              },
              {
                id: `item-test-${timestamp}-2`,
                productName: `Test Product ${i}B`,
                sku: `TEST-${i}B-002`,
                quantity: 1,
                price: Math.ceil(subtotal / 2),
                subtotal: Math.ceil(subtotal / 2),
                totalAmount: Math.ceil(subtotal / 2),
                updatedAt: new Date(),
              },
            ],
          },
        },
        include: {
          OrderItem: true,
        },
      });

      orders.push(order);
      console.log(`\n✅ Order ${i} created:`);
      console.log(`   Order #: ${order.orderNumber}`);
      console.log(`   Total: $${(order.totalAmount / 100).toFixed(2)}`);
      console.log(`   Status: ${order.status}`);
      console.log(`   Items: ${order.OrderItem.length}`);
    } catch (error) {
      console.error(`❌ Error creating order ${i}:`, error.message);
    }
  }

  if (orders.length === 0) {
    console.error('\n❌ No orders were created!');
    return;
  }

  console.log('\n' + '='.repeat(70));
  console.log('🎉 SUCCESS! Test orders created.\n');
  console.log('📋 Summary:');
  console.log(`   Store: ${store.name}`);
  console.log(`   Orders created: ${orders.length}`);
  console.log(`   Total value: $${(orders.reduce((sum, o) => sum + o.totalAmount, 0) / 100).toFixed(2)}`);
  console.log('\n🎯 Next Steps:');
  console.log('   1. Go to: http://localhost:3000/dashboard/orders');
  console.log(`   2. Select store: "${store.name}"`);
  console.log(`   3. You will see ${orders.length} orders with [Invoice] buttons!`);
  console.log('   4. Click any [Invoice] button to download PDF\n');
  console.log('💡 The invoice button is now VISIBLE in the Actions column.');
  console.log('   No need to click the ⋮ menu - it\'s right there!\n');
}

main()
  .catch((error) => {
    console.error('\n❌ Error:');
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
