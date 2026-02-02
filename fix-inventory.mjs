import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const products = await prisma.product.findMany({
  where: { variants: { some: {} } },
  select: { 
    id: true, 
    name: true, 
    inventoryQty: true, 
    variants: { select: { inventoryQty: true } } 
  }
});

let fixedCount = 0;
for (const p of products) {
  const variantSum = p.variants.reduce((sum, v) => sum + v.inventoryQty, 0);
  if (p.inventoryQty !== variantSum) {
    await prisma.product.update({
      where: { id: p.id },
      data: { inventoryQty: variantSum }
    });
    console.log(`Fixed: ${p.name} (${p.inventoryQty} → ${variantSum})`);
    fixedCount++;
  }
}

console.log(`\nFixed ${fixedCount} products`);
await prisma.$disconnect();
