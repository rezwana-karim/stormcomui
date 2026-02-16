import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Delete subscription to test "no subscription" modal
  const deleted = await prisma.subscription.delete({
    where: {
      storeId: 'cmlj7azo00003kaysk4tnh2pq',
    },
  });

  console.log('✅ Subscription deleted. Test scenario: NO SUBSCRIPTION');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
