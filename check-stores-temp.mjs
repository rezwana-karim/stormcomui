import { PrismaClient } from './node_modules/.prisma/client/index.js';

const prisma = new PrismaClient();

async function main() {
  // Check stores
  const stores = await prisma.store.findMany({ 
    select: { id: true, name: true, slug: true },
    take: 5
  });
  console.log('Stores:', JSON.stringify(stores, null, 2));

  // Check users
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true },
    take: 5
  });
  console.log('Users:', JSON.stringify(users, null, 2));

  // Check memberships
  const memberships = await prisma.membership.findMany({
    select: { 
      userId: true, 
      role: true,
      organization: { select: { name: true, store: { select: { id: true, name: true } } } }
    },
    take: 10
  });
  console.log('Memberships:', JSON.stringify(memberships, null, 2));

  await prisma.$disconnect();
}

main().catch(e => { console.error(e); prisma.$disconnect(); });
