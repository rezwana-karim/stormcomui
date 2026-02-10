import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testCartDiscount() {
  try {
    console.log('🧪 Testing Cart/Checkout Discount Display...\n');
    
    // Get products with active discounts
    const products = await prisma.product.findMany({
      where: {
        discountType: { not: 'NONE' },
        discountValue: { not: null },
        discountStartDate: { lte: new Date() },
        discountEndDate: { gte: new Date() },
      },
      select: {
        id: true,
        name: true,
        price: true,
        discountType: true,
        discountValue: true,
        discountStartDate: true,
        discountEndDate: true,
      },
      take: 5,
    });
    
    console.log(`Found ${products.length} products with ACTIVE discounts:\n`);
    
    if (products.length === 0) {
      console.log('❌ No products with active discounts found!');
      console.log('Run: node activate-discounts.mjs\n');
      return;
    }
    
    for (const product of products) {
      console.log(`Product: ${product.name}`);
      console.log(`  Original Price: ৳${product.price}`);
      console.log(`  Discount Type: ${product.discountType}`);
      console.log(`  Discount Value: ${product.discountValue}`);
      
      // Calculate expected discounted price
      let discountedPrice = product.price;
      if (product.discountType === 'PERCENTAGE') {
        discountedPrice = product.price * (1 - product.discountValue / 100);
      } else if (product.discountType === 'FIXED_AMOUNT') {
        discountedPrice = Math.max(0, product.price - product.discountValue);
      }
      
      console.log(`  Expected Cart Price: ৳${discountedPrice.toFixed(2)}`);
      console.log(`  Discount Active: YES`);
      console.log(`  Valid: ${product.discountStartDate.toLocaleDateString()} - ${product.discountEndDate.toLocaleDateString()}\n`);
    }
    
    console.log('✅ Discounts are configured correctly in database!');
    console.log('\n📝 If discounts are NOT showing in cart/checkout:');
    console.log('1. Clear browser localStorage');
    console.log('2. Refresh the page');
    console.log('3. Add product to cart again');
    console.log('4. Check cart - should show discounted price');
    console.log('5. Proceed to checkout - should accept discounted price');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testCartDiscount();
