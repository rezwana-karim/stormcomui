const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkProblemSession() {
  try {
    const sessionId = 'cs_1770020843410_9rqnwi6k8bd';
    
    const carts = await prisma.cart.findMany({
      where: { sessionId },
      select: {
        id: true,
        status: true,
        totalValue: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });
    
    console.log(`Carts for session ${sessionId}:`);
    carts.forEach(cart => {
      console.log(`  ${cart.id.slice(-8)} - ${cart.status.padEnd(15)} - $${cart.totalValue.toFixed(2)}`);
    });
    
    // Delete the older duplicate and fix the constraint
    if (carts.length > 1) {
      const duplicateCart = carts.find(c => c.status === 'CHECKOUT_INITIATED');
      if (duplicateCart) {
        console.log(`\nDeleting duplicate CHECKOUT_INITIATED cart: ${duplicateCart.id.slice(-8)}`);
        
        await prisma.cart.delete({
          where: { id: duplicateCart.id }
        });
        
        console.log('✅ Duplicate cart deleted');
      }
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkProblemSession();