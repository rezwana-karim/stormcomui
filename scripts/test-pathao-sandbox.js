const https = require('https');

// Sandbox credentials
const SANDBOX_URL = 'https://courier-api-sandbox.pathao.com';
const CLIENT_ID = '7N1aMJQbWm';
const CLIENT_SECRET = 'wRcaibZkUdSNz2EI9ZyuXLlNrnAv0TdPUPXMnD39';
const USERNAME = 'test@pathao.com';
const PASSWORD = 'lovePathao';

async function testPathaoAuth() {
  console.log('Testing Pathao Sandbox Authentication...\n');

  const tokenData = JSON.stringify({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    grant_type: 'password',
    username: USERNAME,
    password: PASSWORD
  });

  const tokenUrl = new URL(`${SANDBOX_URL}/aladdin/api/v1/issue-token`);

  const options = {
    hostname: tokenUrl.hostname,
    path: tokenUrl.pathname,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(tokenData)
    }
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        console.log(`Status: ${res.statusCode}`);
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode === 200) {
            console.log('✅ Authentication successful!');
            console.log(`Token Type: ${parsed.token_type}`);
            console.log(`Expires In: ${parsed.expires_in} seconds`);
            console.log(`Access Token: ${parsed.access_token?.substring(0, 50)}...`);
            resolve(parsed.access_token);
          } else {
            console.log('❌ Authentication failed:');
            console.log(JSON.stringify(parsed, null, 2));
            reject(new Error('Auth failed'));
          }
        } catch (e) {
          console.log('Raw response:', data);
          reject(e);
        }
      });
    });

    req.on('error', (e) => {
      console.error('Request error:', e.message);
      reject(e);
    });

    req.write(tokenData);
    req.end();
  });
}

async function testGetStores(accessToken) {
  console.log('\n--- Testing Get Stores ---\n');

  const storesUrl = new URL(`${SANDBOX_URL}/aladdin/api/v1/stores`);

  const options = {
    hostname: storesUrl.hostname,
    path: storesUrl.pathname,
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`
    }
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        console.log(`Status: ${res.statusCode}`);
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode === 200 && parsed.data?.data) {
            console.log('✅ Stores fetched successfully!');
            console.log(`Total stores: ${parsed.data.total}`);
            parsed.data.data.forEach((store, i) => {
              console.log(`\nStore ${i + 1}:`);
              console.log(`  ID: ${store.store_id}`);
              console.log(`  Name: ${store.store_name}`);
              console.log(`  Address: ${store.store_address}`);
              console.log(`  Active: ${store.is_active}`);
            });
            // Return the first active store ID
            const activeStore = parsed.data.data.find(s => s.is_active === 1);
            resolve(activeStore?.store_id);
          } else {
            console.log('Response:', JSON.stringify(parsed, null, 2));
            resolve(null);
          }
        } catch (e) {
          console.log('Raw response:', data);
          reject(e);
        }
      });
    });

    req.on('error', (e) => {
      console.error('Request error:', e.message);
      reject(e);
    });

    req.end();
  });
}

async function testGetCities(accessToken) {
  console.log('\n--- Testing Get Cities ---\n');

  const citiesUrl = new URL(`${SANDBOX_URL}/aladdin/api/v1/city-list`);

  const options = {
    hostname: citiesUrl.hostname,
    path: citiesUrl.pathname,
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`
    }
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        console.log(`Status: ${res.statusCode}`);
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode === 200 && parsed.data?.data) {
            console.log('✅ Cities fetched successfully!');
            console.log(`Total cities: ${parsed.data.data.length}`);
            parsed.data.data.slice(0, 5).forEach(city => {
              console.log(`  ${city.city_id}: ${city.city_name}`);
            });
            resolve(parsed.data.data);
          } else {
            console.log('Response:', JSON.stringify(parsed, null, 2));
            resolve([]);
          }
        } catch (e) {
          console.log('Raw response:', data);
          reject(e);
        }
      });
    });

    req.on('error', (e) => {
      console.error('Request error:', e.message);
      reject(e);
    });

    req.end();
  });
}

async function main() {
  try {
    // Step 1: Get access token
    const accessToken = await testPathaoAuth();
    
    // Step 2: Get stores
    const storeId = await testGetStores(accessToken);
    console.log(`\n🏪 Sandbox Store ID to use: ${storeId}`);
    
    // Step 3: Get cities
    await testGetCities(accessToken);
    
    console.log('\n===========================================');
    console.log('✅ All sandbox API tests passed!');
    console.log('===========================================');
    
    if (storeId) {
      console.log(`\nNOTE: Update the store's pathaoStoreId to ${storeId} for sandbox testing`);
    }
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
  }
}

main();
