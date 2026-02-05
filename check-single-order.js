const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const o = await prisma.order.findFirst({
    where: { orderNumber: 'ORD-00001' },
    select: {
      orderNumber: true,
      pathaoCityId: true,
      pathaoZoneId: true,
      shippingAddress: true,
    },
  });
  
  console.log('Order:', o.orderNumber);
  console.log('pathaoCityId:', o.pathaoCityId);
  console.log('pathaoZoneId:', o.pathaoZoneId);
  console.log('shippingAddress:', o.shippingAddress);
  
  try {
    const addr = JSON.parse(o.shippingAddress || '{}');
    console.log('\nParsed address:');
    console.log('  pathao_city_id:', addr.pathao_city_id);
    console.log('  pathao_zone_id:', addr.pathao_zone_id);
  } catch (e) {
    console.log('Error:', e);
  }
  
  await prisma.$disconnect();
}

check();
