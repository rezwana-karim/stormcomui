import prisma from '../src/lib/prisma';

async function main() {
  console.log('📊 Checking database...\n');

  // Check users
  const users = await prisma.user.findMany({
    take: 10,
    select: { id: true, email: true, name: true, isSuperAdmin: true, accountStatus: true }
  });
  console.log('Users:', JSON.stringify(users, null, 2));

  // Check stores
  const stores = await prisma.store.findMany({
    take: 10,
    select: { id: true, name: true, slug: true, organizationId: true }
  });
  console.log('\nStores:', JSON.stringify(stores, null, 2));

  // Check templates
  const templates = await prisma.storeTemplate.findMany({
    take: 10,
    select: { id: true, name: true, slug: true, isFeatured: true }
  });
  console.log('\nTemplates:', JSON.stringify(templates, null, 2));
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
