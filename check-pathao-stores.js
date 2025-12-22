const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Get the store's Pathao config
  const store = await prisma.store.findFirst({
    where: { name: 'Demo Store' },
    select: {
      id: true,
      pathaoClientId: true,
      pathaoClientSecret: true,
      pathaoUsername: true,
      pathaoPassword: true,
      pathaoMode: true,
      pathaoStoreId: true,
      pathaoStoreName: true,
    }
  });
  
  console.log('=== Store Configuration ===');
  console.log('Mode:', store.pathaoMode);
  console.log('Configured Store ID:', store.pathaoStoreId);
  console.log('Configured Store Name:', store.pathaoStoreName);
  
  const baseUrl = store.pathaoMode === 'production' 
    ? 'https://api-hermes.pathao.com' 
    : 'https://courier-api-sandbox.pathao.com';
  
  // Get access token
  const authResponse = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({
      client_id: store.pathaoClientId,
      client_secret: store.pathaoClientSecret,
      username: store.pathaoUsername,
      password: store.pathaoPassword,
      grant_type: 'password',
    }),
  });
  
  if (!authResponse.ok) {
    console.error('Auth failed:', authResponse.status, await authResponse.text());
    return;
  }
  
  const authData = await authResponse.json();
  const accessToken = authData.access_token;
  console.log('\nAuthentication successful!');
  
  // Get available stores from Pathao
  console.log('\n=== Fetching Stores from Pathao ===');
  const storesResponse = await fetch(`${baseUrl}/aladdin/api/v1/stores`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Accept': 'application/json',
    },
  });
  
  if (!storesResponse.ok) {
    console.error('Failed to fetch stores:', storesResponse.status, await storesResponse.text());
    return;
  }
  
  const storesData = await storesResponse.json();
  console.log('Available Stores:');
  
  if (storesData.data?.data?.length > 0) {
    storesData.data.data.forEach((s, i) => {
      console.log(`\n  Store ${i + 1}:`);
      console.log(`    ID: ${s.store_id}`);
      console.log(`    Name: ${s.store_name}`);
      console.log(`    Address: ${s.store_address}`);
      console.log(`    City ID: ${s.city_id}`);
      console.log(`    Zone ID: ${s.zone_id}`);
      
      // Check if this matches our configured store
      if (s.store_id === store.pathaoStoreId) {
        console.log(`    ✅ MATCHES CONFIGURED STORE ID!`);
      }
    });
  } else {
    console.log('No stores found!');
    console.log('Raw response:', JSON.stringify(storesData, null, 2));
  }
}

main().finally(() => prisma.$disconnect());
