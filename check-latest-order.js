const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Get most recent orders with Pathao shipment
  const orders = await prisma.order.findMany({
    where: {
      OR: [
        { trackingNumber: { not: null } },
        { pathaoConsignmentId: { not: null } }
      ]
    },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: {
      id: true,
      orderNumber: true,
      trackingNumber: true,
      pathaoConsignmentId: true,
      shippingStatus: true,
      shippingMethod: true,
      trackingUrl: true,
      createdAt: true,
      store: { select: { name: true, pathaoMode: true } }
    }
  });
  
  console.log('=== Orders with Pathao Shipment ===\n');
  if (orders.length === 0) {
    console.log('No orders with Pathao shipments found.');
    
    // Show latest orders instead
    const latestOrders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        orderNumber: true,
        trackingNumber: true,
        pathaoConsignmentId: true,
        shippingStatus: true,
        shippingMethod: true,
        createdAt: true,
        store: { select: { name: true, pathaoMode: true } }
      }
    });
    
    console.log('\n=== Latest 5 Orders ===');
    latestOrders.forEach(o => {
      console.log(`\nOrder: ${o.orderNumber}`);
      console.log(`  Store: ${o.store.name} (Pathao Mode: ${o.store.pathaoMode})`);
      console.log(`  Tracking Number: ${o.trackingNumber || 'NOT SET'}`);
      console.log(`  Pathao Consignment ID: ${o.pathaoConsignmentId || 'NOT SET'}`);
      console.log(`  Shipping Status: ${o.shippingStatus}`);
      console.log(`  Shipping Method: ${o.shippingMethod || 'NOT SET'}`);
      console.log(`  Created: ${o.createdAt}`);
    });
  } else {
    orders.forEach(o => {
      console.log(`Order: ${o.orderNumber}`);
      console.log(`  Store: ${o.store.name} (Pathao Mode: ${o.store.pathaoMode})`);
      console.log(`  Tracking Number: ${o.trackingNumber}`);
      console.log(`  Pathao Consignment ID: ${o.pathaoConsignmentId}`);
      console.log(`  Shipping Status: ${o.shippingStatus}`);
      console.log(`  Tracking URL: ${o.trackingUrl}`);
      console.log(`  Created: ${o.createdAt}`);
      console.log('');
    });
  }
}

main().finally(() => prisma.$disconnect());
