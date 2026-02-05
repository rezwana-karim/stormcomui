const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const stores = await prisma.store.findMany({
    select: {
      id: true,
      name: true,
      pathaoEnabled: true,
      pathaoMode: true,
      pathaoStoreId: true,
      pathaoClientId: true,
    }
  });
  
  console.log('=== Stores Pathao Configuration ===\n');
  stores.forEach(store => {
    console.log(`Store: ${store.name}`);
    console.log(`  ID: ${store.id}`);
    console.log(`  Pathao Enabled: ${store.pathaoEnabled}`);
    console.log(`  Pathao Mode: ${store.pathaoMode}`);
    console.log(`  Pathao Store ID: ${store.pathaoStoreId}`);
    console.log(`  Pathao Client ID: ${store.pathaoClientId ? store.pathaoClientId.substring(0, 10) + '...' : 'NOT SET'}`);
    console.log('');
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
