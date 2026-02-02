/**
 * Check Recent Carts Script
 * 
 * Shows all carts created recently to debug why storefront carts aren't showing in dashboard
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Checking recent carts in database...\n');

  // Get all carts from the last 24 hours
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  
  const recentCarts = await prisma.cart.findMany({
    where: {
      createdAt: { gte: yesterday },
    },
    include: {
      items: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  console.log(`📊 Found ${recentCarts.length} carts in last 24 hours:\n`);

  for (const cart of recentCarts) {
    console.log(`Cart ID: ${cart.id}`);
    console.log(`  Status: ${cart.status}`);
    console.log(`  Email: ${cart.email || 'No email'}`);
    console.log(`  Session: ${cart.sessionId}`);
    console.log(`  Value: $${cart.totalValue || 0}`);
    console.log(`  Items: ${cart.items.length}`);
    console.log(`  Created: ${cart.createdAt.toISOString()}`);
    console.log(`  Updated: ${cart.updatedAt.toISOString()}`);
    console.log(`  Checkout Started: ${cart.checkoutInitiatedAt || 'Not started'}`);
    console.log(`  Abandoned At: ${cart.abandonedAt || 'Not abandoned'}`);
    
    if (cart.items.length > 0) {
      console.log(`  Products:`);
      for (const item of cart.items) {
        console.log(`    - ${item.productName} (${item.quantity}x $${item.price})`);
      }
    }
    console.log('');
  }

  // Check abandoned cart counts by status
  console.log('📈 Cart counts by status:');
  const statusCounts = await prisma.cart.groupBy({
    by: ['status'],
    _count: { status: true },
  });

  for (const count of statusCounts) {
    console.log(`  ${count.status}: ${count._count.status} carts`);
  }

  console.log('\n🎯 Dashboard query (ABANDONED carts):');
  const abandonedCount = await prisma.cart.count({
    where: { 
      storeId: 'cmktft3xt000eka5kmwib7hkc', 
      status: 'ABANDONED' 
    },
  });
  console.log(`  Demo store ABANDONED carts: ${abandonedCount}`);

  console.log('\n🛒 Active carts that could become abandoned:');
  const activeCarts = await prisma.cart.findMany({
    where: {
      storeId: 'cmktft3xt000eka5kmwib7hkc',
      status: 'ACTIVE',
      createdAt: { gte: yesterday },
    },
    select: {
      id: true,
      sessionId: true,
      email: true,
      totalValue: true,
      createdAt: true,
      checkoutInitiatedAt: true,
      items: { select: { productName: true, quantity: true } },
    },
  });

  console.log(`Found ${activeCarts.length} ACTIVE carts from demo store:`);
  for (const cart of activeCarts) {
    console.log(`  - Session: ${cart.sessionId}`);
    console.log(`    Value: $${cart.totalValue || 0}`);
    console.log(`    Created: ${cart.createdAt.toLocaleString()}`);
    console.log(`    Checkout: ${cart.checkoutInitiatedAt ? 'Started' : 'Not started'}`);
    if (cart.items.length > 0) {
      console.log(`    Items: ${cart.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}`);
    }
    console.log('');
  }
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });