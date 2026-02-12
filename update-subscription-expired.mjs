import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Set subscription to EXPIRED to test critical state modal
  const updated = await prisma.subscription.update({
    where: {
      storeId: 'cmlj7azo00003kaysk4tnh2pq',
    },
    data: {
      status: 'EXPIRED',
    },
  });

  console.log('✅ Subscription updated to EXPIRED:', {
    storeId: updated.storeId,
    status: updated.status,
    trialEndsAt: updated.trialEndsAt,
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
