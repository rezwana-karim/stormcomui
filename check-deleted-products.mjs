import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkAllProducts() {
  try {
    // Check total including deleted
    const totalWithDeleted = await prisma.product.count({
      where: {
        deletedAt: {
          not: null,
        },
      },
    });
    
    const totalActive = await prisma.product.count({
      where: {
        deletedAt: null,
      },
    });
    
    console.log(`Active products: ${totalActive}`);
    console.log(`Soft-deleted products: ${totalWithDeleted}`);
    console.log(`Total products: ${totalActive + totalWithDeleted}`);
    
    if (totalWithDeleted > 0) {
      console.log('\n🗑️  Soft-deleted products:');
      const deleted = await prisma.product.findMany({
        where: {
          deletedAt: {
            not: null,
          },
        },
        select: {
          id: true,
          name: true,
          sku: true,
          deletedAt: true,
        },
        take: 10,
      });
      
      deleted.forEach(p => {
        console.log(`- ${p.name} (SKU: ${p.sku}) - Deleted: ${p.deletedAt.toISOString()}`);
      });
      
      console.log('\n💡 To restore deleted products, run:');
      console.log('   node restore-products.mjs');
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkAllProducts();
