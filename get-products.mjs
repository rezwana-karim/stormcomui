import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const products = await prisma.product.findMany({
  take: 3,
  orderBy: { createdAt: 'desc' },
  select: {
    id: true,
    name: true,
    variants: {
      select: { id: true, name: true, sku: true }
    }
  }
});

console.log(JSON.stringify(products, null, 2));
await prisma.$disconnect();
