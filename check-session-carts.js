const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkSessionCarts() {
  try {
    const sessionId = 'cs_1770020843410_9rqnwi6k8bd';
    
    const carts = await prisma.cart.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' }
    });
    
    console.log(`Carts with sessionId ${sessionId}:\n`);
    carts.forEach((cart, i) => {
      console.log(`${i + 1}. Cart ID: ${cart.id}`);
      console.log(`   Status: ${cart.status}`);
      console.log(`   Value: $${cart.totalValue}`);
      console.log(`   Created: ${cart.createdAt}`);
      console.log();
    });
    
    // Check if there's already an ABANDONED cart with this sessionId
    const abandonedCart = carts.find(c => c.status === 'ABANDONED');
    if (abandonedCart) {
      console.log(`⚠️  Already have an ABANDONED cart: ${abandonedCart.id}`);
      console.log(`   The unique constraint (sessionId, status) prevents multiple ABANDONED carts`);
      console.log(`   with the same sessionId.`);
      console.log(`\n   Need to delete or modify the old ABANDONED cart first.`);
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkSessionCarts();
