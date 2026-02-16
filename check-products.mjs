import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    const products = await prisma.product.findMany({
      take: 5,
      select: {
        id: true,
        name: true,
        price: true,
        storeId: true,
        status: true,
        store: {
          select: {
            name: true,
            slug: true
          }
        }
      }
    });
    
    console.log('Total products found:', products.length);
    console.log(JSON.stringify(products, null, 2));
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
