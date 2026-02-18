#!/usr/bin/env node

import fetch from 'node-fetch';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const BASE_URL = 'http://localhost:3001';

async function testInvoiceAPI() {
  console.log('\n=== TESTING INVOICE DOWNLOAD API ===\n');
  
  try {
    // Step 1: Get the demo store
    console.log('📍 Step 1: Finding demo store...');
    const store = await prisma.store.findFirst({
      where: { slug: 'demo-store' },
      select: { id: true, name: true, slug: true }
    });
    
    if (!store) {
      console.error('❌ Demo store not found');
      process.exit(1);
    }
    console.log(`✅ Found store: ${store.name} (${store.slug})`);
    
    // Step 2: Get the latest order for this store
    console.log('\n📍 Step 2: Finding latest order...');
    const order = await prisma.order.findFirst({
      where: { storeId: store.id },
      orderBy: { createdAt: 'desc' },
      select: { 
        id: true, 
        orderNumber: true, 
        status: true,
        paymentStatus: true,
        customerName: true,
        customerEmail: true,
        createdAt: true
      }
    });
    
    if (!order) {
      console.error('❌ No orders found for this store');
      console.log('   Please complete an order first');
      process.exit(1);
    }
    
    console.log(`✅ Found order:`);
    console.log(`   ID: ${order.id}`);
    console.log(`   Order#: ${order.orderNumber}`);
    console.log(`   Status: ${order.status}`);
    console.log(`   Payment: ${order.paymentStatus}`);
    console.log(`   Customer: ${order.customerName} (${order.customerEmail})`);
    
    // Step 3: Test the orders API endpoint
    console.log(`\n📍 Step 3: Testing GET /api/store/${store.slug}/orders/${order.id}...`);
    const orderApiUrl = `${BASE_URL}/api/store/${store.slug}/orders/${order.id}`;
    console.log(`   URL: ${orderApiUrl}`);
    
    const orderResponse = await fetch(orderApiUrl);
    console.log(`   Status: ${orderResponse.status}`);
    
    if (!orderResponse.ok) {
      const errorText = await orderResponse.text();
      console.error(`❌ API Error:`, errorText);
      process.exit(1);
    }
    
    const orderData = await orderResponse.json();
    console.log(`✅ Order API Response received`);
    console.log(`   Order number: ${orderData.order.orderNumber}`);
    console.log(`   Status: ${orderData.order.status}`);
    console.log(`   Payment: ${orderData.order.paymentStatus}`);
    console.log(`   Items: ${orderData.order.items.length}`);
    console.log(`   Total: ${orderData.order.total} ${orderData.order.currency}`);
    
    // Step 4: Test the invoice API endpoint
    console.log(`\n📍 Step 4: Testing GET /api/store/${store.slug}/orders/${order.id}/invoice...`);
    const invoiceApiUrl = `${BASE_URL}/api/store/${store.slug}/orders/${order.id}/invoice`;
    console.log(`   URL: ${invoiceApiUrl}`);
    
    const invoiceResponse = await fetch(invoiceApiUrl);
    console.log(`   Status: ${invoiceResponse.status}`);
    console.log(`   Content-Type: ${invoiceResponse.headers.get('content-type')}`);
    
    if (!invoiceResponse.ok) {
      const errorText = await invoiceResponse.text();
      console.error(`❌ Invoice API Error:`, errorText);
      process.exit(1);
    }
    
    const buffer = await invoiceResponse.buffer();
    console.log(`✅ Invoice PDF generated`);
    console.log(`   Size: ${buffer.length} bytes`);
    
    // Step 5: Show success page URL
    console.log(`\n📍 Step 5: Success Page URLs to test:`);
    console.log(`   📄 Success Page:`);
    console.log(`   ${BASE_URL}/store/${store.slug}/checkout/success?orderId=${order.id}`);
    console.log(`\n   📥 Direct Invoice Download:`);
    console.log(`   ${invoiceApiUrl}`);
    
    console.log('\n✅ ALL TESTS PASSED!\n');
    console.log('🎯 Next steps:');
    console.log('1. Navigate to the Success Page URL above');
    console.log('2. You should see the "Download Invoice" button');
    console.log('3. Click it to download the PDF');
    console.log('4. If button is not visible, check browser DevTools Console (F12)');
    
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

testInvoiceAPI();
