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
    }
  });
  
  console.log('=== Store Configuration ===');
  console.log('Mode:', store.pathaoMode);
  console.log('Store ID:', store.pathaoStoreId);
  
  // Test with both sandbox and production to see which one has the orders
  const urls = {
    sandbox: 'https://courier-api-sandbox.pathao.com',
    production: 'https://api-hermes.pathao.com',
  };
  
  for (const [mode, baseUrl] of Object.entries(urls)) {
    console.log(`\n=== Testing ${mode.toUpperCase()} API ===`);
    console.log('URL:', baseUrl);
    
    try {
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
        console.log(`Auth failed for ${mode}:`, authResponse.status);
        continue;
      }
      
      const authData = await authResponse.json();
      const accessToken = authData.access_token;
      console.log('Auth successful!');
      
      // Try to find our orders
      const trackingNumbers = ['DT221225Q3FPST', 'DT221225LXSZJB', 'DT221225QNP9MR'];
      
      for (const tracking of trackingNumbers) {
        try {
          const infoResponse = await fetch(`${baseUrl}/aladdin/api/v1/orders/${tracking}/info`, {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Accept': 'application/json',
            },
          });
          
          if (infoResponse.ok) {
            const data = await infoResponse.json();
            console.log(`\n✅ FOUND ${tracking} in ${mode}!`);
            console.log('  Status:', data.data?.order_status);
            console.log('  Store ID:', data.data?.store_id);
          } else {
            console.log(`❌ ${tracking}: Not found in ${mode}`);
          }
        } catch (err) {
          console.log(`❌ ${tracking}: Error - ${err.message}`);
        }
      }
    } catch (error) {
      console.log(`Failed to connect to ${mode}:`, error.message);
    }
  }
}

main().finally(() => prisma.$disconnect());
