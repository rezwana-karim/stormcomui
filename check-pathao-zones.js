// Test script to list zones for Dhaka city
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  // Get Pathao config from store
  const store = await prisma.store.findUnique({
    where: { id: 'cmjean8jl000ekab02lco3fjx' },
    select: {
      pathaoClientId: true,
      pathaoClientSecret: true,
      pathaoUsername: true,
      pathaoPassword: true,
      pathaoMode: true,
    },
  });
  
  if (!store) {
    console.log('Store not found');
    return;
  }
  
  console.log('Pathao Mode:', store.pathaoMode);
  
  const baseUrl = store.pathaoMode === 'production'
    ? 'https://api-hermes.pathao.com'
    : 'https://courier-api-sandbox.pathao.com';
  
  // Get access token
  const tokenRes = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: store.pathaoClientId,
      client_secret: store.pathaoClientSecret,
      username: store.pathaoUsername,
      password: store.pathaoPassword,
      grant_type: 'password',
    }),
  });
  
  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    console.log('Failed to get token:', tokenData);
    return;
  }
  
  console.log('Got access token');
  
  // Get zones for city 1 (Dhaka)
  const zonesRes = await fetch(`${baseUrl}/aladdin/api/v1/cities/1/zone-list`, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  
  const zonesData = await zonesRes.json();
  
  console.log('\nZones for City 1 (Dhaka):');
  console.log('Total zones:', zonesData.data?.data?.length || 0);
  
  // Find Mohammadpur zone (common area in Dhaka)
  const mohammadpur = zonesData.data?.data?.find(z => z.zone_name.toLowerCase().includes('mohammadpur'));
  console.log('\nMohammadpur zone:', mohammadpur || 'NOT FOUND');
  
  // Find Dhanmondi zone
  const dhanmondi = zonesData.data?.data?.find(z => z.zone_name.toLowerCase().includes('dhanmondi'));
  console.log('Dhanmondi zone:', dhanmondi || 'NOT FOUND');
  
  // Find Mirpur zone
  const mirpur = zonesData.data?.data?.find(z => z.zone_name.toLowerCase().includes('mirpur'));
  console.log('Mirpur zone:', mirpur || 'NOT FOUND');
  
  // Show first 20 zones with their IDs
  console.log('\nFirst 20 zones:');
  zonesData.data?.data?.slice(0, 20).forEach(zone => {
    console.log(`  ${zone.zone_id} - ${zone.zone_name}`);
  });
  
  await prisma.$disconnect();
}

main().catch(console.error);
