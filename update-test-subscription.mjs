import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Set trial to end in 2 days to trigger the modal
  const trialEndsAt = new Date();
  trialEndsAt.setDate(trialEndsAt.getDate() + 2);

  const updated = await prisma.subscription.update({
    where: {
      storeId: 'cmlj7azo00003kaysk4tnh2pq',
    },
    data: {
      trialEndsAt: trialEndsAt,
    },
  });

  console.log('✅ Subscription updated:', {
    storeId: updated.storeId,
    status: updated.status,
    trialEndsAt: updated.trialEndsAt,
    daysRemaining: Math.ceil((updated.trialEndsAt - new Date()) / (1000 * 60 * 60 * 24)),
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
