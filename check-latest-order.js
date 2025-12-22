const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Get most recent order
  const order = await prisma.order.findFirst({
    orderBy: { createdAt: 'desc' },
    include: {
      items: true,
      store: { select: { name: true } }
    }
  });
  
  console.log('=== Latest Order ===');
  console.log(JSON.stringify({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    totalAmount: order.totalAmount,
    shippingAddress: order.shippingAddress,
    shippingMethod: order.shippingMethod,
    shippingStatus: order.shippingStatus,
    trackingNumber: order.trackingNumber,
    pathaoCityId: order.pathaoCityId,
    pathaoZoneId: order.pathaoZoneId,
    pathaoAreaId: order.pathaoAreaId,
    createdAt: order.createdAt,
    store: order.store.name,
    items: order.items.map(i => ({ product: i.productName, qty: i.quantity, price: i.price }))
  }, null, 2));
}

main().finally(() => prisma.$disconnect());
