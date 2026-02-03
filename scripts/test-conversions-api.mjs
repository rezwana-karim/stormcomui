/**
 * Test script for Conversions API with persistence
 */

const testConversionsAPI = async () => {
  const baseUrl = 'http://localhost:3000';
  
  console.log('🧪 Testing Conversions API...\n');
  
  // Test 1: Create a new event
  console.log('Test 1: Create new ViewContent event');
  const eventId = `test_event_${Date.now()}`;
  
  const response1 = await fetch(`${baseUrl}/api/integrations/facebook/conversions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventName: 'ViewContent',
      eventId,
      userData: {
        email: 'test@example.com',
        phone: '+1234567890',
      },
      customData: {
        currency: 'USD',
        value: 99.99,
        contentIds: ['product-123'],
        contentType: 'product',
      },
    }),
  });
  const data1 = await response1.json();
  console.log(`  Status: ${response1.status}`);
  console.log(`  Response:`, JSON.stringify(data1, null, 2));
  
  // Test 2: Send same event again (should be deduplicated)
  console.log('\nTest 2: Resend same event (deduplication test)');
  const response2 = await fetch(`${baseUrl}/api/integrations/facebook/conversions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventName: 'ViewContent',
      eventId, // Same eventId
      userData: { email: 'test@example.com' },
      customData: { value: 99.99 },
    }),
  });
  const data2 = await response2.json();
  console.log(`  Status: ${response2.status}`);
  console.log(`  Response:`, JSON.stringify(data2, null, 2));
  console.log(`  Duplicate detected: ${data2.duplicate === true ? '✅ YES' : '❌ NO'}`);
  
  // Test 3: Check retry queue stats
  console.log('\nTest 3: Check retry queue stats');
  const response3 = await fetch(`${baseUrl}/api/integrations/facebook/conversions/retry`);
  const data3 = await response3.json();
  console.log(`  Status: ${response3.status}`);
  console.log(`  Stats:`, JSON.stringify(data3.stats, null, 2));
  
  console.log('\n✅ All tests completed!');
};

testConversionsAPI().catch(console.error);
