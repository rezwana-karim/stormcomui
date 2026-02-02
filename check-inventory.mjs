import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const products = await prisma.product.findMany({
  where: { variants: { some: {} } },
  select: { 
    id: true, 
    name: true, 
    inventoryQty: true, 
    variants: { select: { name: true, inventoryQty: true } } 
  }
});

const mismatched = products.filter(p => {
  const variantSum = p.variants.reduce((sum, v) => sum + v.inventoryQty, 0);
  return p.inventoryQty !== variantSum;
});

if (mismatched.length === 0) {
  console.log('All products with variants have correct inventory totals!');
} else {
  console.log('Mismatched products:');
  mismatched.forEach(p => {
    const sum = p.variants.reduce((s, v) => s + v.inventoryQty, 0);
    console.log(`- ${p.name}: product=${p.inventoryQty}, variants sum=${sum}`);
  });
}

await prisma.$disconnect();
