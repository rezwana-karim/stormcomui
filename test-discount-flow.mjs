import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testDiscountFlow() {
  try {
    console.log('🧪 Testing Discount Flow...\n');
    
    // Get the product with discount
    const product = await prisma.product.findFirst({
      where: {
        discountType: { not: 'NONE' },
      },
      select: {
        id: true,
        name: true,
        sku: true,
        price: true,
        discountType: true,
        discountValue: true,
        discountStartDate: true,
        discountEndDate: true,
      },
    });
    
    if (!product) {
      console.log('❌ No product with discount found');
      console.log('Creating test product with 10% discount...\n');
      
      const store = await prisma.store.findFirst();
      const testProduct = await prisma.product.create({
        data: {
          storeId: store.id,
          name: 'Test Product',
          slug: 'test-product-discount',
          sku: 'TEST-DISC-001',
          price: 100,
          discountType: 'PERCENTAGE',
          discountValue: 10,
          discountStartDate: new Date(),
          discountEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          description: 'Test product with discount',
          inventoryQty: 100,
          status: 'ACTIVE',
          images: JSON.stringify([]),
        },
      });
      
      console.log(`✅ Created test product: ${testProduct.name}`);
      console.log(`   Price: ৳${testProduct.price}`);
      console.log(`   Discount: ${testProduct.discountValue}% OFF`);
      console.log(`   Final Price: ৳${testProduct.price * (1 - testProduct.discountValue / 100)}`);
      
    } else {
      console.log('✅ Found product with discount:');
      console.log(`   Name: ${product.name}`);
      console.log(`   SKU: ${product.sku}`);
      console.log(`   Original Price: ৳${product.price}`);
      console.log(`   Discount: ${product.discountValue}${product.discountType === 'PERCENTAGE' ? '%' : '৳'} OFF`);
      
      // Calculate discounted price
      let finalPrice = product.price;
      if (product.discountType === 'PERCENTAGE' && product.discountValue) {
        finalPrice = product.price * (1 - product.discountValue / 100);
      } else if (product.discountType === 'FIXED_AMOUNT' && product.discountValue) {
        finalPrice = Math.max(0, product.price - product.discountValue);
      }
      
      console.log(`   Final Price: ৳${finalPrice.toFixed(2)}`);
      console.log(`   Discount Active: ${product.discountStartDate && product.discountEndDate ? 'YES' : 'NO'}`);
    }
    
    console.log('\n✅ Discount flow is ready to test!');
    console.log('\n📝 Test Steps:');
    console.log('1. Open http://localhost:3000/store/demo-store');
    console.log('2. Add a product with discount to cart');
    console.log('3. Check cart shows discounted price');
    console.log('4. Proceed to checkout');
    console.log('5. Verify order creates successfully with discounted price');
    
  } catch (error) {
    console.error('❌  Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testDiscountFlow();
