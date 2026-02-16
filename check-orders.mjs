import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const orders = await prisma.Order.findMany({
  take: 5,
  select: {
    id: true,
    orderNumber: true,
    storeId: true,
    Store: {
      select: {
        name: true,
        slug: true
      }
    }
  }
});

console.log(JSON.stringify(orders, null, 2));
await prisma.$disconnect();
