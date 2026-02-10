import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkProducts() {
  try {
    const count = await prisma.product.count();
    console.log('Total products:', count);
    
    const products = await prisma.product.findMany({
      take: 5,
      select: {
        id: true,
        name: true,
        sku: true,
        price: true,
        inventoryQty: true,
        discountValue: true,
        deletedAt: true,
      },
    });
    
    console.log('\nFirst 5 products:');
    products.forEach(p => {
      console.log(`- ${p.name} (SKU: ${p.sku}, Price: ${p.price}, Inventory: ${p.inventoryQty}, Discount: ${p.discountValue}, Deleted: ${p.deletedAt ? 'YES' : 'NO'})`);
    });
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkProducts();
