const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const stores = await prisma.store.findMany({
    select: { id: true, name: true, slug: true, subdomain: true }
  });
  console.log(JSON.stringify(stores, null, 2));
}

main().finally(() => prisma.$disconnect());
