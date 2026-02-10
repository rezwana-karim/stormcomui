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
      pathaoAccessToken: true,
      pathaoRefreshToken: true,
      pathaoTokenExpiry: true,
      pathaoStoreId: true,
    }
  });
  
  console.log('=== Store Pathao Config ===');
  console.log('Mode:', store.pathaoMode);
  console.log('Store ID:', store.pathaoStoreId);
  console.log('Client ID:', store.pathaoClientId ? store.pathaoClientId.substring(0, 20) + '...' : 'NOT SET');
  
  // Determine API URL
  const baseUrl = store.pathaoMode === 'production' 
    ? 'https://api-hermes.pathao.com' 
    : 'https://courier-api-sandbox.pathao.com';
  console.log('API Base URL:', baseUrl);
  
  // Get fresh access token
  console.log('\n=== Authenticating with Pathao ===');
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
  console.log('Got access token:', accessToken.substring(0, 30) + '...');
  
  // Check recent tracking numbers
  const orders = await prisma.order.findMany({
    where: { trackingNumber: { not: null } },
    orderBy: { createdAt: 'desc' },
    take: 3,
    select: {
      orderNumber: true,
      trackingNumber: true,
      createdAt: true,
    }
  });
  
  console.log('\n=== Recent Orders with Tracking ===');
  for (const order of orders) {
    console.log(`\nOrder: ${order.orderNumber}`);
    console.log(`Tracking: ${order.trackingNumber}`);
    
    // Try to get order info from Pathao
    try {
      const infoResponse = await fetch(`${baseUrl}/aladdin/api/v1/orders/${order.trackingNumber}/info`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json',
        },
      });
      
      console.log('Pathao API Status:', infoResponse.status);
      const infoData = await infoResponse.json();
      
      if (infoResponse.ok && infoData.data) {
        console.log('Order exists in Pathao!');
        console.log('  Status:', infoData.data.order_status);
        console.log('  Merchant Order:', infoData.data.merchant_order_id);
      } else {
        console.log('Order NOT found in Pathao:', infoData.message || JSON.stringify(infoData));
      }
    } catch (error) {
      console.error('Error fetching order info:', error.message);
    }
  }
}

main().finally(() => prisma.$disconnect());
