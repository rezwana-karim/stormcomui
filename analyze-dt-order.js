const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Find order with specific tracking number
  const order = await prisma.order.findFirst({
    where: { trackingNumber: 'DT221225Q3FPST' },
    include: {
      store: {
        select: {
          name: true,
          pathaoMode: true,
          pathaoStoreId: true,
        }
      }
    }
  });
  
  if (!order) {
    console.log('Order not found!');
    return;
  }
  
  console.log('=== Order Details ===');
  console.log('Order Number:', order.orderNumber);
  console.log('Tracking Number:', order.trackingNumber);
  console.log('Store:', order.store.name);
  console.log('Store Pathao Mode:', order.store.pathaoMode);
  console.log('Store Pathao ID:', order.store.pathaoStoreId);
  console.log('Created At:', order.createdAt);
  console.log('Shipped At:', order.shippedAt);
  
  // Get shipping address
  let address;
  try {
    address = typeof order.shippingAddress === 'string' 
      ? JSON.parse(order.shippingAddress) 
      : order.shippingAddress;
  } catch {
    address = order.shippingAddress;
  }
  
  console.log('\n=== Shipping Address ===');
  console.log(JSON.stringify(address, null, 2));
  
  // Check if the order data matches what Pathao would need
  console.log('\n=== Analysis ===');
  
  // DT prefix means "Doorstep" (no COD) or possibly sandbox
  // DC prefix means "Doorstep COD" (Cash on Delivery)
  const prefix = order.trackingNumber.substring(0, 2);
  console.log('Tracking Prefix:', prefix);
  
  if (prefix === 'DT') {
    console.log('  This is likely a NON-COD order or could be from sandbox');
  } else if (prefix === 'DC') {
    console.log('  This is a COD order (Cash on Delivery)');
  }
  
  // Payment method
  console.log('Payment Method:', order.paymentMethod);
  console.log('Total Amount:', order.totalAmount);
}

main().finally(() => prisma.$disconnect());
