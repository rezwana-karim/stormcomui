/**
 * Simple Abandonment Detection
 * Direct implementation that doesn't rely on vendor configs
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function simpleAbandonmentDetection() {
  console.log('🔍 Running simple abandonment detection...\n');

  try {
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    
    // Find carts that initiated checkout more than 30 minutes ago
    const carts = await prisma.cart.findMany({
      where: {
        status: 'CHECKOUT_INITIATED',
        checkoutInitiatedAt: {
          lt: thirtyMinutesAgo
        }
      },
      select: {
        id: true,
        sessionId: true,
        email: true,
        totalValue: true,
        checkoutInitiatedAt: true,
        storeId: true
      }
    });

    console.log(`📊 Found ${carts.length} carts to mark as abandoned:`);
    
    if (carts.length === 0) {
      console.log('✅ No carts need to be marked as abandoned');
      return { processed: 0, abandoned: 0, errors: 0 };
    }

    let abandoned = 0;
    let errors = 0;

    for (const cart of carts) {
      try {
        console.log(`Processing cart ${cart.id}...`);
        console.log(`  Value: $${cart.totalValue}`);
        console.log(`  Checkout time: ${cart.checkoutInitiatedAt?.toISOString()}`);
        console.log(`  Minutes ago: ${Math.floor((Date.now() - cart.checkoutInitiatedAt.getTime()) / (1000 * 60))}`);

        // Mark as abandoned
        await prisma.cart.update({
          where: { id: cart.id },
          data: {
            status: 'ABANDONED',
            abandonedAt: new Date()
          }
        });

        console.log(`✅ Marked cart ${cart.id} as ABANDONED`);
        abandoned++;

      } catch (error) {
        console.error(`❌ Error processing cart ${cart.id}:`, error.message);
        errors++;
      }
    }

    console.log(`\n📊 Results:`);
    console.log(`  Processed: ${carts.length}`);
    console.log(`  Successfully abandoned: ${abandoned}`);
    console.log(`  Errors: ${errors}`);

    return { processed: carts.length, abandoned, errors };

  } catch (error) {
    console.error('❌ Error during abandonment detection:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  simpleAbandonmentDetection().catch(console.error);
}

module.exports = { simpleAbandonmentDetection };