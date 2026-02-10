import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function activateDiscounts() {
  try {
    console.log('🔄 Activating discounts for products...\n');
    
    // Find products with discounts but no dates
    const productsWithDiscounts = await prisma.product.findMany({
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
        discountStartDate: true,
        discountEndDate: true,
      },
    });
    
    console.log(`Found ${productsWithDiscounts.length} products with discounts\n`);
    
    const startDate = new Date();
    const endDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000); // 90 days from now
    
    for (const product of productsWithDiscounts) {
      const needsUpdate = !product.discountStartDate || !product.discountEndDate;
      
      if (needsUpdate) {
        await prisma.product.update({
          where: { id: product.id },
          data: {
            discountStartDate: startDate,
            discountEndDate: endDate,
          },
        });
        
        console.log(`✅ Activated discount for: ${product.name}`);
        console.log(`   Price: ৳${product.price}`);
        console.log(`   Discount: ${product.discountValue}${product.discountType === 'PERCENTAGE' ? '%' : '৳'}`);
        
        // Calculate final price
        let finalPrice = product.price;
        if (product.discountType === 'PERCENTAGE' && product.discountValue) {
          finalPrice = product.price * (1 - product.discountValue / 100);
        } else if (product.discountType === 'FIXED_AMOUNT' && product.discountValue) {
          finalPrice = Math.max(0, product.price - product.discountValue);
        }
        console.log(`   Final Price: ৳${finalPrice.toFixed(2)}\n`);
      } else {
        console.log(`⏭️  ${product.name} already has active discount dates\n`);
      }
    }
    
    console.log('✅ All discounts activated!');
    console.log(`   Valid from: ${startDate.toLocaleDateString()}`);
    console.log(`   Valid until: ${endDate.toLocaleDateString()}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

activateDiscounts();
