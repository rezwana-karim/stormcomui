import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  // Find all CHECKOUT_INITIATED carts
  const carts = await prisma.cart.findMany({
    where: { status: 'CHECKOUT_INITIATED' },
    select: { id: true, sessionId: true, status: true, checkoutInitiatedAt: true, totalValue: true }
  });
  
  console.log('CHECKOUT_INITIATED carts:', JSON.stringify(carts, null, 2));

  if (carts.length > 0) {
    // Set checkoutInitiatedAt to 45 minutes ago to simulate abandonment
    const fortyFiveMinAgo = new Date(Date.now() - 45 * 60 * 1000);
    
    for (const cart of carts) {
      await prisma.cart.update({
        where: { id: cart.id },
        data: { checkoutInitiatedAt: fortyFiveMinAgo }
      });
      console.log(`Updated cart ${cart.id} checkoutInitiatedAt to ${fortyFiveMinAgo.toISOString()}`);
    }
  }

  // Also check all carts
  const allCarts = await prisma.cart.findMany({
    select: { id: true, status: true, checkoutInitiatedAt: true, totalValue: true }
  });
  console.log('\nAll carts:', JSON.stringify(allCarts, null, 2));

  await prisma.$disconnect();
}

main().catch(console.error);
