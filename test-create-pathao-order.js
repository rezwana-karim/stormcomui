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
  
  const baseUrl = store.pathaoMode === 'production' 
    ? 'https://api-hermes.pathao.com' 
    : 'https://courier-api-sandbox.pathao.com';
  
  console.log('API URL:', baseUrl);
  
  // Get access token
  console.log('\n=== Getting Access Token ===');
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
  console.log('Got access token!');
  
  // Create a test order
  console.log('\n=== Creating Test Order ===');
  
  const orderData = {
    store_id: store.pathaoStoreId,
    merchant_order_id: 'TEST-' + Date.now(),
    recipient_name: 'Test Customer',
    recipient_phone: '01712345678',
    recipient_address: 'House 123, Road 5, Block A, Gulshan 1',
    recipient_city: 1, // Dhaka
    recipient_zone: 4, // Gulshan 1
    recipient_area: 50, // Road 05
    delivery_type: 48, // Normal
    item_type: 2, // Parcel
    item_quantity: 1,
    item_weight: 0.5,
    amount_to_collect: 500,
    item_description: 'Test Product',
  };
  
  console.log('Order data:', JSON.stringify(orderData, null, 2));
  
  const orderResponse = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify(orderData),
  });
  
  console.log('\nResponse Status:', orderResponse.status);
  const responseText = await orderResponse.text();
  console.log('Response Body:', responseText);
  
  if (orderResponse.ok) {
    const data = JSON.parse(responseText);
    console.log('\n=== Order Created! ===');
    console.log('Consignment ID:', data.data?.consignment_id);
    console.log('Order Status:', data.data?.order_status);
    console.log('Delivery Fee:', data.data?.delivery_fee);
    
    // Verify the order exists
    if (data.data?.consignment_id) {
      console.log('\n=== Verifying Order Exists ===');
      const verifyResponse = await fetch(`${baseUrl}/aladdin/api/v1/orders/${data.data.consignment_id}/info`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json',
        },
      });
      
      console.log('Verify Status:', verifyResponse.status);
      const verifyData = await verifyResponse.json();
      console.log('Verify Response:', JSON.stringify(verifyData, null, 2));
    }
  }
}

main().finally(() => prisma.$disconnect());
