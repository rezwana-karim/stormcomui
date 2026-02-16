/**
 * Test Product Sync API
 * 
 * Run with: node scripts/test-product-sync.mjs
 */

// Load environment variables
import { config } from 'dotenv';
config({ path: '.env.local' });

async function main() {
  console.log('=== Testing Product Sync API ===\n');
  
  // We need to get a session cookie first or use a test session
  // For testing, let's call the API without auth to see the error
  
  const url = 'http://localhost:3000/api/integrations/facebook/products/sync';
  
  console.log('Testing POST', url);
  console.log('Body:', JSON.stringify({ syncAll: true }));
  console.log('');
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // We'd need to add session cookie here for authenticated request
      },
      body: JSON.stringify({ syncAll: true }),
    });
    
    const data = await response.json();
    
    console.log('Status:', response.status);
    console.log('Response:', JSON.stringify(data, null, 2));
  } catch (error) {
    console.log('Error:', error.message);
  }
}

main().catch(console.error);
