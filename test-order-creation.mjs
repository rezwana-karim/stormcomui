// Test order creation API directly
// This bypasses UI and tests the backend endpoint

const TEST_STORE_SLUG = 'demo-store';
const TEST_PRODUCT_ID = 'cmlaff0cl000bka005qk5jtkd';
const TEST_PRODUCT_PRICE = 25;
const BASE_URL = process.env.NEXTAUTH_URL || 'http://localhost:3000';

const testOrderPayload = {
  customer: {
    email: 'test@example.com',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+8801234567890',
  },
  shippingAddress: {
    address: '123 Main Street',
    city: 'Dhaka',
    state: 'Dhaka Division',
    postalCode: '1000',
    country: 'Bangladesh',
  },
  billingAddress: {
    address: '123 Main Street',
    city: 'Dhaka',
    state: 'Dhaka Division',
    postalCode: '1000',
    country: 'Bangladesh',
  },
  items: [
    {
      productId: TEST_PRODUCT_ID,
      quantity: 2,
      price: TEST_PRODUCT_PRICE,
    },
  ],
  subtotal: TEST_PRODUCT_PRICE * 2,
  taxAmount: 0,
  shippingAmount: 0,
  courierAmount: 50,
  discountAmount: 0,
  totalAmount: (TEST_PRODUCT_PRICE * 2) + 50,
  paymentMethod: 'CASH_ON_DELIVERY',
};

async function testOrderCreation() {
  console.log('🧪 Testing order creation API...\n');
  console.log(`📍 Endpoint: POST ${BASE_URL}/api/store/${TEST_STORE_SLUG}/orders\n`);
  
  try {
    const response = await fetch(`${BASE_URL}/api/store/${TEST_STORE_SLUG}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testOrderPayload),
    });

    console.log(`📊 Response Status: ${response.status} ${response.statusText}\n`);

    const contentType = response.headers.get('content-type');
    let responseData;

    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      const text = await response.text();
      console.log('⚠️ Non-JSON response received:');
      console.log(text.substring(0, 500));
      return;
    }

    if (response.ok) {
      console.log('✅ Order created successfully!\n');
      console.log('📦 Order Details:');
      console.log(`   - Order ID: ${responseData.id}`);
      console.log(`   - Order Number: ${responseData.orderNumber}`);
      console.log(`   - Status: ${responseData.status}`);
      console.log(`   - Total: ৳${responseData.totalAmount}`);
      console.log(`   - Payment: ${responseData.paymentMethod}`);
      console.log(`\n🎉 Test PASSED: Order creation works!`);
      
      // Test invoice generation
      console.log('\n\n🧪 Testing invoice generation...');
      await testInvoiceGeneration(responseData.id);
    } else {
      console.log('❌ Order creation failed!\n');
      console.log('Error Details:');
      console.log(JSON.stringify(responseData, null, 2));
      console.log(`\n🚫 Test FAILED: ${responseData.error || responseData.message || 'Unknown error'}`);
    }
  } catch (error) {
    console.log('❌ Request failed!\n');
    console.error('Error:', error.message);
    console.log(`\n🚫 Test FAILED: ${error.message}`);
  }
}

async function testInvoiceGeneration(orderId) {
  try {
    const response = await fetch(`${BASE_URL}/api/orders/${orderId}/invoice`, {
      method: 'GET',
    });

    console.log(`📊 Invoice Response Status: ${response.status} ${response.statusText}\n`);

    if (response.ok) {
      const contentType = response.headers.get('content-type');
      
      if (contentType && contentType.includes('application/pdf')) {
        console.log('✅ Invoice PDF generated successfully!');
        const buffer = await response.arrayBuffer();
        console.log(`   - PDF Size: ${buffer.byteLength} bytes`);
        console.log('\n🎉 Test PASSED: Invoice generation works!');
      } else {
        console.log('⚠️ Invoice response is not a PDF');
        const text = await response.text();
        console.log(text.substring(0, 200));
      }
    } else {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      console.log('❌ Invoice generation failed!');
      console.log(JSON.stringify(errorData, null, 2));
      console.log('\n🚫 Test FAILED: Invoice generation failed');
    }
  } catch (error) {
    console.log('❌ Invoice request failed!');
    console.error('Error:', error.message);
    console.log(`\n🚫 Test FAILED: ${error.message}`);
  }
}

// Run the test
testOrderCreation();
