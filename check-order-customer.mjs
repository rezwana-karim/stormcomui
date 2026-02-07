import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkOrder() {
  try {
    const orders = await prisma.Order.findMany({
      where: {
        orderNumber: 'ORD-20260206-7576'
      },
      include: {
        Customer: true,
        Store: true
      }
    });

    console.log('Found orders:', JSON.stringify(orders, null, 2));

    // Also check what store demo-store has
    const store = await prisma.Store.findUnique({
      where: { slug: 'demo-store' },
      include: {
        Order: {
          take: 5,
          include: {
            Customer: true
          }
        }
      }
    });

    console.log('\n\nDemo store orders:', JSON.stringify(store?.Order || [], null, 2));
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkOrder();
