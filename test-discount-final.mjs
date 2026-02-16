import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function finalDiscountTest() {
  try {
    console.log('🎯 Final Discount Fix Verification\n');
    console.log('='.repeat(50));
    
    // 1. Verify database has active discounts
    const productsWithDiscounts = await prisma.product.findMany({
      where: {
        discountType: { not: 'NONE' },
        discountValue: { not: null },
        discountStartDate: { lte: new Date() },
        discountEndDate: { gte: new Date() },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        price: true,
        discountType: true,
        discountValue: true,
        variants: {
          select: {
            id: true,
            name: true,
            sku: true,
            price: true,
            discountType: true,
            discountValue: true,
          },
        },
      },
      take: 3,
    });
    
    console.log(`\n✅ Found ${productsWithDiscounts.length} products with active discounts:\n`);
    
    for (const product of productsWithDiscounts) {
      console.log(`📦 ${product.name} (${product.sku})`);
      console.log(`   URL: /store/demo-store/products/${product.slug}`);
      console.log(`   Original Price: ৳${product.price}`);
      console.log(`   Discount: ${product.discountValue}${product.discountType === 'PERCENTAGE' ? '%' : '৳'}`);
      
      // Calculate expected price
      let expectedPrice = product.price;
      if (product.discountType === 'PERCENTAGE') {
        expectedPrice = product.price * (1 - product.discountValue / 100);
      } else if (product.discountType === 'FIXED_AMOUNT') {
        expectedPrice = Math.max(0, product.price - product.discountValue);
      }
      console.log(`   Expected Cart Price: ৳${expectedPrice.toFixed(2)}`);
      
      if (product.variants.length > 0) {
        console.log(`   Variants: ${product.variants.length}`);
        for (const variant of product.variants) {
          if (variant.discountType && variant.discountType !== 'NONE' && variant.discountValue) {
            console.log(`      - ${variant.name}: Has variant-level discount (${variant.discountValue}${variant.discountType === 'PERCENTAGE' ? '%' : '৳'})`);
          }
        }
      }
      console.log('');
    }
    
    // 2. Check variant discount support
    const variantsWithDiscounts = await prisma.productVariant.findMany({
      where: {
        discountType: { not: 'NONE' },
        discountValue: { not: null },
      },
      select: {
        id: true,
        name: true,
        sku: true,
        price: true,
        discountType: true,
        discountValue: true,
        product: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
      take: 3,
    });
    
    if (variantsWithDiscounts.length > 0) {
      console.log(`✅ Found ${variantsWithDiscounts.length} variants with their own discounts\n`);
    }
    
    console.log('='.repeat(50));
    console.log('\n🧪 TEST INSTRUCTIONS:\n');
    console.log('1. Open browser: http://localhost:3000/store/demo-store');
    console.log('2. Find and click on a product with discount (look for discount badge)');
    console.log('3. Verify the price shows DISCOUNTED price');
    console.log('4. Click "Add to Cart"');
    console.log('5. Go to cart - verify price is DISCOUNTED');
    console.log('6. Proceed to checkout');
    console.log('7. Complete checkout form');
    console.log('8. Submit order');
    console.log('9. ✅ Order should be created successfully!\n');
    
    console.log('🔧 FIXES APPLIED:');
    console.log('✅ Added discount fields to ProductVariant model');
    console.log('✅ Updated checkout API to validate discounted prices');
    console.log('✅ Fixed product detail page to pass variant discount fields');
    console.log('✅ Updated Variant interface to include discount fields');
    console.log('✅ Fixed AddToCartButton to calculate variant-level discounts');
    console.log('✅ Updated ProductDetails to pass discount  fields to AddToCartButton');
    console.log('✅ Variant discounts now take priority over product discounts\n');
    
    console.log('🚨 IMPORTANT: Clear browser cache/localStorage if issues persist!');
    console.log('   - Press F12 → Application tab → Clear Storage → Clear site data\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

finalDiscountTest();
