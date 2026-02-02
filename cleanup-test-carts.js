/**
 * Cleanup Test Carts
 * Removes test/abandoned carts from the database
 * 
 * Usage: node cleanup-test-carts.js
 * 
 * Options:
 * - node cleanup-test-carts.js --all          (delete all carts)
 * - node cleanup-test-carts.js --abandoned    (delete only abandoned carts)
 * - node cleanup-test-carts.js --old          (delete carts older than 1 day)
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function cleanupCarts() {
  const args = process.argv.slice(2);
  const mode = args[0] || '--abandoned';

  try {
    console.log('🧹 Starting cart cleanup...\n');

    let deleteCondition = {};
    let description = '';

    switch (mode) {
      case '--all':
        deleteCondition = {};
        description = 'ALL carts';
        break;
      
      case '--abandoned':
        deleteCondition = { status: 'ABANDONED' };
        description = 'ABANDONED carts';
        break;
      
      case '--old':
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        deleteCondition = {
          createdAt: { lt: oneDayAgo },
          status: { in: ['ABANDONED', 'COMPLETED'] }
        };
        description = 'carts older than 1 day (ABANDONED or COMPLETED)';
        break;
      
      default:
        console.log('❌ Invalid option. Use: --all, --abandoned, or --old');
        process.exit(1);
    }

    // Count carts to be deleted
    const count = await prisma.cart.count({ where: deleteCondition });

    if (count === 0) {
      console.log(`✅ No ${description} found. Nothing to delete.\n`);
      return;
    }

    console.log(`⚠️  Found ${count} ${description}`);
    console.log('   This will permanently delete these carts and their items.\n');

    // In a real scenario, you might want to add a confirmation prompt here
    console.log('⏳ Proceeding with deletion...\n');

    // Delete cart items first (foreign key constraint)
    const deletedItems = await prisma.cartItem.deleteMany({
      where: {
        cart: deleteCondition
      }
    });

    // Delete cart events
    const deletedEvents = await prisma.abandonedCartEvent.deleteMany({
      where: {
        cart: deleteCondition
      }
    });

    // Delete carts
    const deletedCarts = await prisma.cart.deleteMany({
      where: deleteCondition
    });

    console.log('✅ Cleanup complete!');
    console.log(`   - Deleted ${deletedCarts.count} carts`);
    console.log(`   - Deleted ${deletedItems.count} cart items`);
    console.log(`   - Deleted ${deletedEvents.count} cart events\n`);

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  } finally {
    await prisma.$disconnect();
  }
}

cleanupCarts();
