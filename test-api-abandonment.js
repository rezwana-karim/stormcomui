/**
 * Test API Abandonment Detection
 * Tests the actual API endpoint
 */

async function testApiAbandonmentDetection() {
  console.log('🔍 Testing API abandonment detection...\n');

  try {
    const url = 'http://localhost:3001/api/cron/detect-abandoned';
    
    console.log(`Making POST request to: ${url}`);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log(`Response status: ${response.status}`);
    console.log(`Response status text: ${response.statusText}`);

    const result = await response.json();
    
    console.log('\n📊 API Response:');
    console.log(JSON.stringify(result, null, 2));

    if (response.ok) {
      console.log('\n✅ API abandonment detection successful!');
      console.log(`Processed: ${result.processed || 0} carts`);
      console.log(`Abandoned: ${result.abandoned || 0} carts`);
      console.log(`Errors: ${result.errors || 0} carts`);
    } else {
      console.log('\n❌ API abandonment detection failed');
    }

  } catch (error) {
    console.error('❌ Error calling API:', error.message);
    console.log('\n🔧 This might mean:');
    console.log('1. Dev server is not running');
    console.log('2. Port is different than 3001');
    console.log('3. API endpoint has an error');
  }
}

// Run the test
testApiAbandonmentDetection().catch(console.error);