import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const result = await prisma.cart.updateMany({
    where: { status: 'ABANDONED' },
    data: { email: 'customer@example.com' },
  });
  console.log('Updated', result.count, 'abandoned carts with email');

  // Also update the abandonedAt to be old enough (>60 min ago) for first reminder
  const sixtyMinAgo = new Date(Date.now() - 65 * 60 * 1000);
  const result2 = await prisma.cart.updateMany({
    where: { status: 'ABANDONED' },
    data: { abandonedAt: sixtyMinAgo },
  });
  console.log('Updated', result2.count, 'abandoned carts abandonedAt to', sixtyMinAgo.toISOString());

  // Verify
  const carts = await prisma.cart.findMany({
    where: { status: 'ABANDONED' },
    select: { id: true, email: true, status: true, abandonedAt: true, storeId: true, totalValue: true },
  });
  console.log('Abandoned carts:', JSON.stringify(carts, null, 2));

  await prisma.$disconnect();
}

main().catch(console.error);
