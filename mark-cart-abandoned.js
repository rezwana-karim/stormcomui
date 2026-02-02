const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function markAsAbandoned() {
  try {
    // Find the cart that we just marked as CHECKOUT_INITIATED
    const cart = await prisma.cart.findFirst({
      where: {
        status: 'CHECKOUT_INITIATED',
        totalValue: { gte: 999, lte: 1000 }
      },
      include: {
        items: true
      }
    });

    if (!cart) {
      console.log('❌ Cart not found');
      return;
    }

    console.log(`Found cart: ${cart.id}`);
    console.log(`Store ID: ${cart.storeId}`);
    console.log(`Items: ${cart.items.length}`);
    console.log(`Value: $${cart.totalValue}`);
    console.log('\nMarking as ABANDONED...\n');

    // Mark as ABANDONED (handle the unique constraint by also setting abandonedAt)
    const updated = await prisma.cart.update({
      where: { id: cart.id },
      data: {
        status: 'ABANDONED',
        abandonedAt: new Date()
      }
    });

    console.log('✅ Cart marked as ABANDONED!');
    console.log(`Status: ${updated.status}`);
    console.log(`Checkout Initiated: ${updated.checkoutInitiatedAt}`);
    console.log('\n📊 Check dashboard at:');
    console.log(`http://localhost:3001/dashboard/stores/${cart.storeId}/recovery`);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

markAsAbandoned();
