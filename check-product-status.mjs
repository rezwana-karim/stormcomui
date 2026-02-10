import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkProductStatus() {
  try {
    const product = await prisma.product.findFirst({
      where: { sku: 'SS-00167u' },
      select: {
        id: true,
        name: true,
        sku: true,
        status: true,
        storeId: true,
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });
    
    if (!product) {
      console.log('❌ Product not found');
      return;
    }
    
    console.log('✅ Product found:');
    console.log(`- Name: ${product.name}`);
    console.log(`- SKU: ${product.sku}`);
    console.log(`- Status: ${product.status}`);
    console.log(`- Store: ${product.store.name} (${product.store.slug})`);
    console.log(`- Store ID: ${product.storeId}`);
    
    if (product.status === 'DRAFT') {
      console.log('\n⚠️  Product is in DRAFT status');
      console.log('To see it in the product list:');
      console.log('1. Go to http://localhost:3000/dashboard/products');
      console.log('2. Make sure the correct store is selected');
      console.log('3. Clear any status filters OR select "Draft" status');
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkProductStatus();
