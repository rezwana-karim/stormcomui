// Quick script to trigger product sync for testing
// Run: node trigger-sync.mjs

async function triggerSync() {
  try {
    const response = await fetch('http://localhost:3000/api/integrations/facebook/products/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Note: This will fail without proper authentication cookies
        // This is just for demonstration - you'll need to add auth
      },
      body: JSON.stringify({ syncAll: true })
    });

    const data = await response.json();
    console.log('Response status:', response.status);
    console.log('Response data:', JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error:', error);
  }
}

triggerSync();
