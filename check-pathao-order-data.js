const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const orders = await prisma.order.findMany({
    where: { storeId: 'cmjean8jl000ekab02lco3fjx' },
    select: {
      orderNumber: true,
      pathaoCityId: true,
      pathaoZoneId: true,
      shippingAddress: true,
    },
    take: 10,
  });
  
  console.log('Sample orders with Pathao data:');
  console.log('================================');
  
  for (const o of orders) {
    console.log('\nOrder:', o.orderNumber);
    console.log('  pathaoCityId (DB field):', o.pathaoCityId);
    console.log('  pathaoZoneId (DB field):', o.pathaoZoneId);
    
    try {
      const addr = JSON.parse(o.shippingAddress || '{}');
      console.log('  addr.pathao_city_id:', addr.pathao_city_id);
      console.log('  addr.pathao_zone_id:', addr.pathao_zone_id);
    } catch (e) {
      console.log('  Error parsing address:', e.message);
    }
  }
  
  await prisma.$disconnect();
}

check();
