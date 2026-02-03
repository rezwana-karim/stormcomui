const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkUserStores() {
  // Get the owner@example.com user first
  const user = await prisma.user.findUnique({
    where: { email: 'owner@example.com' }
  });
  
  if (!user) {
    console.log('User not found');
    return;
  }
  
  console.log('User ID:', user.id);
  
  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    include: {
      organization: {
        include: {
          store: true,
        },
      },
    },
  });

  console.log('User memberships:', memberships.length);
  memberships.forEach(m => {
    console.log('Org:', m.organization.name, 'Store:', m.organization.store?.name, 'StoreID:', m.organization.store?.id);
  });
  
  await prisma.$disconnect();
}

checkUserStores().catch(console.error);