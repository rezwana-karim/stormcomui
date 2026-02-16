// Get test data from database for order creation test
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function getTestData() {
  try {
    // Get first active store with products
    const store = await prisma.store.findFirst({
      where: {
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });

    if (!store) {
      console.log('❌ No active store found');
      process.exit(1);
    }

    console.log(`✅ Found store: ${store.name} (${store.slug})`);

    // Get first product from this store
    const product = await prisma.product.findFirst({
      where: {
        storeId: store.id,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        price: true,
        sku: true,
      },
    });

    if (!product) {
      console.log('❌ No products found for this store');
      process.exit(1);
    }

    console.log(`✅ Found product: ${product.name} (${product.sku}) - ৳${product.price}`);
    console.log('\n📋 Test Data:');
    console.log(`   Store ID: ${store.id}`);
    console.log(`   Store Slug: ${store.slug}`);
    console.log(`   Product ID: ${product.id}`);
    console.log(`   Product Price: ${product.price}`);

    // Output JSON for easy copy-paste
    console.log('\n📝 Copy this to test-order-creation.mjs:');
    console.log(`const TEST_STORE_SLUG = '${store.slug}';`);
    console.log(`const TEST_PRODUCT_ID = '${product.id}';`);
    console.log(`const TEST_PRODUCT_PRICE = ${product.price};`);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

getTestData();
