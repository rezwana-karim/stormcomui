// scripts/check-pathao-credentials.js
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function main() {
  const store = await p.store.findUnique({
    where: { id: 'cmjean8jl000ekab02lco3fjx' },
    select: {
      pathaoUsername: true,
      pathaoPassword: true,
      pathaoClientId: true,
      pathaoClientSecret: true,
      pathaoMode: true,
      pathaoStoreId: true,
    }
  });
  console.log('Pathao credentials:', JSON.stringify(store, null, 2));
}

main().finally(() => p.$disconnect());
