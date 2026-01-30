import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

// Test update with the same data structure the form sends
const productId = 'cml19hls1006xkai4pp9q4a6n';

// Get current product
const product = await prisma.product.findFirst({
  where: { id: productId },
  include: { 
    variants: true,
    store: { select: { id: true, slug: true } }
  }
});

const storeId = product?.store?.id;

console.log('Current product:', product?.name);
console.log('Store ID:', storeId);
console.log('Existing variants:', product?.variants?.length);

// Simulate the form's variant data
const formVariants = product?.variants.map(v => ({
  id: v.id,
  name: v.name,
  sku: v.sku,
  price: v.price,
  inventoryQty: v.inventoryQty,
  options: JSON.stringify({ variant: v.name })
}));

console.log('\nForm variants:', JSON.stringify(formVariants, null, 2));

// Test the update directly via Prisma transaction
console.log('\nAttempting update via transaction...');

try {
  await prisma.$transaction(async (tx) => {
    // Update existing variants
    for (const variant of formVariants) {
      console.log(`Updating variant: ${variant.name} (${variant.id})`);
      await tx.productVariant.update({
        where: { id: variant.id },
        data: {
          name: variant.name,
          sku: variant.sku,
          price: variant.price,
          inventoryQty: variant.inventoryQty,
          options: variant.options,
        },
      });
    }
    
    // Update product
    await tx.product.update({
      where: { id: productId },
      data: {
        name: 'varient updated test',
      },
    });
  });
  
  console.log('\nUpdate successful!');
  
  // Revert the name change
  await prisma.product.update({
    where: { id: productId },
    data: { name: 'varient' },
  });
  console.log('Name reverted back to "varient"');
  
} catch (error) {
  console.error('\nUpdate FAILED!');
  console.error('Error:', error.message);
  if (error.code) console.error('Error Code:', error.code);
  console.error('Stack:', error.stack);
}

await prisma.$disconnect();
