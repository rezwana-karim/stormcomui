const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function clearOldCart() {
  try {
    // Mark the old ABANDONED cart as CONVERTED to free up the constraint
    const updated = await prisma.cart.update({
      where: { id: 'cml4wpldg000akan0kc6xfym3' },
      data: {
        status: 'CONVERTED',
        convertedAt: new Date()
      }
    });
    
    console.log('✅ Old cart marked as CONVERTED:', updated.id);
    console.log('   Now you can mark the new cart as ABANDONED');
    console.log('\nRun: node mark-cart-abandoned.js');
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

clearOldCart();
