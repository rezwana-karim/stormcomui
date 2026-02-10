// test-inventory-issue.mjs - Check inventory values
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Checking inventory values...\n');

  // Get all products with their variants
  const products = await prisma.product.findMany({
    include: {
      variants: {
        select: {
          id: true,
          name: true,
          sku: true,
          inventoryQty: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  console.log(`Found ${products.length} products:\n`);

  for (const product of products) {
    console.log(`📦 ${product.name} (SKU: ${product.sku})`);
    console.log(`   Product Inventory: ${product.inventoryQty}`);
    console.log(`   Track Inventory: ${product.trackInventory}`);
    console.log(`   Status: ${product.inventoryStatus}`);
    
    if (product.variants.length > 0) {
      console.log(`   Variants (${product.variants.length}):`);
      for (const variant of product.variants) {
        console.log(`     - ${variant.name}: ${variant.inventoryQty} units (SKU: ${variant.sku})`);
      }
    }
    
    console.log('');
  }

  // Check if there are products with 0 inventory
  const zeroInventoryProducts = products.filter(p => p.inventoryQty === 0 && p.variants.length === 0);
  const zeroInventoryVariants = products.flatMap(p => 
    p.variants.filter(v => v.inventoryQty === 0).map(v => ({ product: p.name, variant: v.name }))
  );

  console.log('\n⚠️  Issues Found:');
  console.log(`Products with 0 inventory: ${zeroInventoryProducts.length}`);
zeroInventoryProducts.forEach(p => console.log(`  - ${p.name} (ID: ${p.id})`));
  
  console.log(`\nVariants with 0 inventory: ${zeroInventoryVariants.length}`);
  zeroInventoryVariants.forEach(v => console.log(`  - ${v.product} > ${v.variant}`));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
