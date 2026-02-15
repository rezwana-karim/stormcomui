#!/usr/bin/env node
/**
 * Test subscription upgrade with payment flow
 *
 * Note: Uses native fetch available in Node.js 18+
 */

const baseUrl = 'http://localhost:3000';
const planId = '2'; // Basic plan
const billingCycle = 'MONTHLY';
const gateway = 'sslcommerz';

async function testUpgrade() {
  try {
    console.log('🔄 Testing subscription upgrade endpoint...');
    console.log(`  Base URL: ${baseUrl}`);
    console.log(`  Plan ID: ${planId}`);
    console.log(`  Billing Cycle: ${billingCycle}`);
    console.log(`  Gateway: ${gateway}`);

    // Make the upgrade request
    const response = await fetch(`${baseUrl}/api/subscriptions/upgrade`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': 'next-auth.session-token=test', // Note: This is fake - normally you'd get a real token
      },
      body: JSON.stringify({
        planId,
        billingCycle,
        gateway,
      }),
    });

    console.log(`\n📊 Response Status: ${response.status} ${response.statusText}`);

    const data = await response.json();
    console.log('\n📦 Response Body:');
    console.log(JSON.stringify(data, null, 2));

    if (data.requiresRedirect && data.checkoutUrl) {
      console.log('\n✅ SUCCESS: Payment gateway checkout URL generated!');
      console.log(`   Checkout URL: ${data.checkoutUrl}`);
      console.log(`   Transaction ID: ${data.transactionId}`);
      return true;
    } else if (data.success && data.subscription) {
      console.log('\n✅ SUCCESS: Plan upgrade successful (no payment required)!');
      return true;
    } else if (data.error) {
      console.log(`\n❌ ERROR: ${data.error}`);
      if (data.details) {
        console.log('Details:', data.details);
      }
      return false;
    }

    return false;
  } catch (error) {
    console.error('❌ Failed to test upgrade:', error.message);
    return false;
  }
}

testUpgrade().then(success => {
  process.exit(success ? 0 : 1);
});
