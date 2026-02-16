/**
 * Test New SSLCommerz Credentials
 * Verify the new credentials work with SSLCommerz API
 * 
 * WARNING: This script contains credentials and should NOT be committed to version control.
 * Load credentials from environment variables in production usage.
 */

// SECURITY: Load from environment variables instead of hardcoding
const STORE_ID = process.env.SSLCOMMERZ_STORE_ID || 'your_store_id_here';
const STORE_PASSWORD = process.env.SSLCOMMERZ_STORE_PASSWORD || 'your_store_password_here';
const SESSION_API_V4 = 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php';
const SESSION_API_V3 = 'https://sandbox.sslcommerz.com/gwprocess/v3/api.php';

console.log('🔐 Testing New SSLCommerz Credentials\n');
console.log('='.repeat(80));
console.log('\n📋 New Credentials:');
console.log('   Store ID: codes69469d5ee7198');
console.log('   Store Name: testcodesdg7t');
console.log('   Merchant: CodeStorm Hub');
console.log('   Email: rafiqul.islam4@northsouth.edu');
console.log('   Registered URL: www.codestormhub.live');
console.log('\n' + '='.repeat(80));

async function testAPI(apiUrl, version) {
  console.log(`\n🧪 Testing ${version} API: ${apiUrl}`);
  console.log('-'.repeat(80));
  
  const testData = {
    store_id: STORE_ID,
    store_passwd: STORE_PASSWORD,
    total_amount: 100,
    currency: 'BDT',
    tran_id: `TEST_${Date.now()}`,
    success_url: 'http://localhost:3000/api/subscriptions/sslcommerz/success',
    fail_url: 'http://localhost:3000/api/subscriptions/sslcommerz/fail',
    cancel_url: 'http://localhost:3000/api/subscriptions/sslcommerz/cancel',
    ipn_url: 'http://localhost:3000/api/subscriptions/sslcommerz/ipn',
    cus_name: 'Test Customer',
    cus_email: 'test@example.com',
    cus_phone: '01700000000',
    cus_add1: 'Dhaka',
    cus_city: 'Dhaka',
    cus_country: 'Bangladesh',
    shipping_method: 'NO',
    product_name: 'Subscription Plan',
    product_category: 'Service',
    product_profile: 'non-physical-goods'
  };

  try {
    const formData = new URLSearchParams(testData);
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: formData.toString()
    });

    const contentType = response.headers.get('content-type');
    console.log(`   Response Status: ${response.status} ${response.statusText}`);
    console.log(`   Content-Type: ${contentType}`);

    if (contentType?.includes('application/json')) {
      const data = await response.json();
      console.log(`\n   ✅ ${version} API Response (JSON):`);
      console.log('   ' + JSON.stringify(data, null, 2).split('\n').join('\n   '));
      
      if (data.status === 'SUCCESS' && data.GatewayPageURL) {
        console.log(`\n   ✅ ${version} API is working correctly!`);
        console.log(`   Gateway URL: ${data.GatewayPageURL}`);
        return true;
      } else if (data.status === 'FAILED') {
        console.log(`\n   ❌ ${version} API returned FAILED status`);
        console.log(`   Reason: ${data.failedreason || 'Unknown'}`);
        return false;
      } else {
        console.log(`\n   ⚠️  Unexpected response from ${version} API`);
        return false;
      }
    } else {
      const text = await response.text();
      console.log(`\n   ❌ ${version} API returned HTML/Text (API is deprecated):`);
      console.log(`   ${text.substring(0, 300)}...`);
      return false;
    }
  } catch (error) {
    console.log(`\n   ❌ Error testing ${version} API:`);
    console.log(`   ${error.message}`);
    return false;
  }
}

async function main() {
  console.log('\n🚀 Starting API Tests...\n');
  
  // Test v4 API first (recommended)
  const v4Works = await testAPI(SESSION_API_V4, 'v4');
  
  // Test v3 API (for comparison)
  const v3Works = await testAPI(SESSION_API_V3, 'v3');
  
  console.log('\n' + '='.repeat(80));
  console.log('\n📊 Test Results:');
  console.log(`   v4 API: ${v4Works ? '✅ Working' : '❌ Not Working'}`);
  console.log(`   v3 API: ${v3Works ? '✅ Working' : '❌ Not Working (Expected - Deprecated)'}`);
  
  console.log('\n💡 Recommendation:');
  if (v4Works) {
    console.log('   ✅ Use v4 API (already configured in .env.local)');
    console.log('   Your credentials are working correctly!');
    console.log('\n✅ You can now test the subscription payment flow:');
    console.log('   1. Start dev server: npm run dev');
    console.log('   2. Login at http://localhost:3000');
    console.log('   3. Go to /dashboard/subscriptions');
    console.log('   4. Select a plan and complete payment');
    console.log('\n⚠️  Note: For webhooks to work, you need either:');
    console.log('   - ngrok to expose localhost (see WEBHOOK_FIX_GUIDE.md)');
    console.log('   - Deploy to production (www.codestormhub.live)');
  } else {
    console.log('   ❌ Both APIs failed. Please check:');
    console.log('   1. Store ID is correct: codes69469d5ee7198');
    console.log('   2. Store Password is correct: codes69469d5ee7198@ssl');
    console.log('   3. Sandbox store is activated');
    console.log('   4. Contact SSLCommerz support if issue persists');
  }
  
  console.log('\n' + '='.repeat(80));
}

main().catch(console.error);
