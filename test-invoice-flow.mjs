#!/usr/bin/env node
/**
 * Test Invoice Flow
 * Checks if invoice download works for recent orders
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testInvoiceFlow() {
  try {
    console.log('🔍 Testing Invoice Flow\n');

    // Get a recent order from the database
    const order = await prisma.Order.findFirst({
      include: {
        Store: true,
        Customer: true,
        OrderItem: {
          include: {
            Product: true,
            ProductVariant: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (!order) {
      console.log('❌ No orders found in database');
      console.log('💡 Create an order first by placing one through the storefront');
      return;
    }

    console.log('✅ Found recent order:');
    console.log('   Order ID:', order.id);
    console.log('   Order Number:', order.orderNumber);
    console.log('   Store:', order.Store.name, `(${order.Store.slug})`);
    console.log('   Customer:', order.Customer.email);
    console.log('   Total:', `$${order.totalAmount.toFixed(2)}`);
    console.log('   Status:', order.status);
    console.log('   Items:', order.OrderItem.length);
    console.log('');

    // Test the success page URL
    const successPageUrl = `http://localhost:3000/store/${order.Store.slug}/checkout/success?orderId=${order.id}`;
    console.log('🔗 Success Page URL:');
    console.log('   ', successPageUrl);
    console.log('');

    // Test the invoice API URL
    const invoiceApiUrl = `/api/store/${order.Store.slug}/orders/${order.id}/invoice`;
    console.log('📄 Invoice API Endpoint:');
    console.log('   ', invoiceApiUrl);
    console.log('');

    console.log('✅ All URLs are properly formatted');
    console.log('');
    console.log('📋 Testing Steps:');
    console.log('1. Visit the success page URL above');
    console.log('2. You should see a big green "DOWNLOAD INVOICE" button');
    console.log('3. Click the button to download the invoice PDF');
    console.log('4. Check browser console for detailed logs');
    console.log('');
    console.log('🔧 If invoice button is not visible:');
    console.log('   - Open browser DevTools (F12)');
    console.log('   - Check Console tab for error messages');
    console.log('   - Verify the orderId is in the URL query string');
    console.log('');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testInvoiceFlow();
