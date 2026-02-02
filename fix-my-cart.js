const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Find the cart with 2 items worth $999.82
  const cart = await prisma.cart.findFirst({
    where: {
      status: 'ACTIVE',
      totalValue: { gte: 999, lte: 1000 }
    }
  });
  
  if (!cart) {
    console.log('Cart not found');
    return;
  }
  
  console.log(`Found cart: ${cart.id}`);
  console.log(`Marking as CHECKOUT_INITIATED...`);
  
  const updated = await prisma.cart.update({
    where: { id: cart.id },
    data: {
      status: 'CHECKOUT_INITIATED',
      checkoutInitiatedAt: new Date(),
    }
  });
  
  console.log(`✅ Success!`);
  console.log(`Status: ${updated.status}`);
  console.log(`Checkout Initiated At: ${updated.checkoutInitiatedAt.toISOString()}`);
  console.log(`\n⏳ Cart will be marked as ABANDONED in 11 minutes`);
  console.log(`Or run: node trigger-detect-abandoned.js`);
  
  await prisma.$disconnect();
}

main();
