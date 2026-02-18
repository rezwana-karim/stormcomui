#!/usr/bin/env node

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function diagnoseInvoiceIssue() {
  console.log('\n=== INVOICE DOWNLOAD DIAGNOSTIC ===\n');
  
  try {
    // 1. Check if demo store exists
    console.log('1️⃣  Checking if demo store exists...');
    const store = await prisma.store.findFirst({
      where: { slug: 'demo-store' },
      select: { id: true, name: true, slug: true }
    });
    
    if (!store) {
      console.log('❌ Demo store not found!');
      console.log('   Available stores:');
      const stores = await prisma.store.findMany({ select: { id: true, slug: true, name: true } });
      if (stores.length === 0) {
        console.log('   ⚠️  NO STORES IN DATABASE');
      } else {
        stores.forEach(s => console.log(`   - ${s.slug} (${s.name})`));
      }
      process.exit(1);
    }
    console.log(`✅ Store found: ${store.name}`);
    
    // 2. Check if there are any orders
    console.log('\n2️⃣  Checking for orders in demo store...');
    const orderCount = await prisma.order.count({
      where: { storeId: store.id }
    });
    
    if (orderCount === 0) {
      console.log('❌ No orders found!');
      console.log('   You need to place an order first:');
      console.log('   1. Open: http://localhost:3001/store/demo-store');
      console.log('   2. Add products to cart');
      console.log('   3. Go to checkout');
      console.log('   4. Complete payment');
      console.log('   5. You will be redirected to success page');
      process.exit(1);
    }
    
    console.log(`✅ Found ${orderCount} order(s)`);
    
    // 3. Get the latest order
    console.log('\n3️⃣  Getting latest order...');
    const latestOrder = await prisma.order.findFirst({
      where: { storeId: store.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentStatus: true,
        customerEmail: true,
        totalAmount: true,
        _count: { select: { items: true } }
      }
    });
    
    console.log(`✅ Latest order:`);
    console.log(`   Order#: ${latestOrder.orderNumber}`);
    console.log(`   ID: ${latestOrder.id}`);
    console.log(`   Status: ${latestOrder.status}`);
    console.log(`   Payment: ${latestOrder.paymentStatus}`);
    console.log(`   Customer Email: ${latestOrder.customerEmail || 'MISSING'}`);
    console.log(`   Amount: ${latestOrder.totalAmount}`);
    console.log(`   Items: ${latestOrder._count.items}`);
    
    // 4. Check invoice API endpoint
    console.log('\n4️⃣  Invoice API Endpoint URL:');
    const invoiceUrl = `/api/store/${store.slug}/orders/${latestOrder.id}/invoice`;
    console.log(`   ${invoiceUrl}`);
    
    // 5. Success page URL
    console.log('\n5️⃣  Success Page URL (to test):');
    const successUrl = `/store/${store.slug}/checkout/success?orderId=${latestOrder.id}`;
    console.log(`   http://localhost:3001${successUrl}`);
    
    console.log('\n📋 SUMMARY:');
    console.log('================================');
    if (latestOrder.paymentStatus !== 'PAID') {
      console.log(`⚠️  Payment status is "${latestOrder.paymentStatus}" (not PAID)`);
      console.log('   The button might be hidden if payment is not completed');
    }
    
    if (!latestOrder.customerEmail) {
      console.log('⚠️  Customer email is MISSING');
      console.log('   The tracking button won\'t work without it');
    }
    
    console.log('\n✅ TO TEST:');
    console.log('1. Open browser and navigate to the Success Page URL above');
    console.log('2. Check browser DevTools (F12) Console tab for errors');
    console.log('3. Look for "📦 Fetching order from:" log message');
    console.log('4. If you see errors, share them below');
    
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

diagnoseInvoiceIssue();
