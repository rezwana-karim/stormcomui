const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const stores = await prisma.store.findMany({
    select: { id: true, name: true }
  });
  
  console.log('=== STORES ===');
  stores.forEach(s => console.log(`${s.name}: ${s.id}`));
  
  const carts = await prisma.cart.findMany({
    where: { status: 'ABANDONED' },
    select: { id: true, storeId: true, totalValue: true, email: true }
  });
  
  console.log('\n=== ABANDONED CARTS ===');
  console.log(`Found: ${carts.length}`);
  carts.forEach(c => {
    console.log(`  ${c.id.substring(0, 12)}... `);
    console.log(`    Store: ${c.storeId}`);
    console.log(`    Value: $${c.totalValue}`);
    console.log(`    Email: ${c.email || 'None'}`);
  });
  
  await prisma.$disconnect();
}

main();
