const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateStoreId() {
  const updated = await prisma.store.update({
    where: { id: 'cmjean8jl000ekab02lco3fjx' },
    data: { pathaoStoreId: 149416 }
  });
  console.log('Updated pathaoStoreId to:', updated.pathaoStoreId);
  await prisma.$disconnect();
}

updateStoreId();
