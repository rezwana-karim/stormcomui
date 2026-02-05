const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const order = await prisma.order.findFirst({
    where: { trackingNumber: 'DT221225Q3FPST' },
    select: { 
      totalAmount: true, 
      paymentMethod: true,
      orderNumber: true,
    }
  });
  
  console.log('Order:', order.orderNumber);
  console.log('Total Amount:', order.totalAmount);
  console.log('Total Amount Type:', typeof order.totalAmount);
  console.log('Payment Method:', order.paymentMethod);
  
  // Simulate what the API does
  const totalAmount = typeof order.totalAmount === 'object' && 'toNumber' in order.totalAmount
    ? order.totalAmount.toNumber()
    : Number(order.totalAmount);
  
  const codAmount = order.paymentMethod === 'CASH_ON_DELIVERY' ? totalAmount : 0;
  const roundedCod = Math.round(codAmount);
  
  console.log('\nCalculated COD:');
  console.log('  Total as Number:', totalAmount);
  console.log('  COD Amount:', codAmount);
  console.log('  Rounded COD:', roundedCod);
}

main().finally(() => prisma.$disconnect());
