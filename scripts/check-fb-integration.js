const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

p.facebookIntegration.findFirst().then(r => {
  console.log('Facebook Integration Record:');
  console.log('- catalogId:', r?.catalogId);
  console.log('- pageId:', r?.pageId);
  console.log('- accessToken length:', r?.accessToken?.length);
  console.log('- accessToken format valid:', r?.accessToken?.includes(':'));
  console.log('- accessToken first 50 chars:', r?.accessToken?.substring(0, 50));
  p.$disconnect();
}).catch(e => {
  console.error('Error:', e.message);
  p.$disconnect();
});
