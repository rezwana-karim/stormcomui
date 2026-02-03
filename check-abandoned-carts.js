/**
 * Check Abandoned Carts in Database
 * Shows details of abandoned carts for verification
 * 
 * Usage: node check-abandoned-carts.js
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAbandonedCarts() {
  try {
    console.log('🔍 Checking abandoned carts in database...\n');

    // Get all carts by status
    const [active, checkoutInitiated, abandoned, converted, recoverySent, recovered, expired] = await Promise.all([
      prisma.cart.count({ where: { status: 'ACTIVE' } }),
      prisma.cart.count({ where: { status: 'CHECKOUT_INITIATED' } }),
      prisma.cart.count({ where: { status: 'ABANDONED' } }),
      prisma.cart.count({ where: { status: 'CONVERTED' } }),
      prisma.cart.count({ where: { status: 'RECOVERY_SENT' } }),
      prisma.cart.count({ where: { status: 'RECOVERED' } }),
      prisma.cart.count({ where: { status: 'EXPIRED' } }),
    ]);

    console.log('📊 Cart Status Summary:');
    console.log(`   ACTIVE: ${active}`);
    console.log(`   CHECKOUT_INITIATED: ${checkoutInitiated}`);
    console.log(`   ABANDONED: ${abandoned}`);
    console.log(`   CONVERTED: ${converted}`);
    console.log(`   RECOVERY_SENT: ${recoverySent}`);
    console.log(`   RECOVERED: ${recovered}`);
    console.log(`   EXPIRED: ${expired}`);
    console.log(`   TOTAL: ${active + checkoutInitiated + abandoned + converted + recoverySent + recovered + expired}\n`);

    // Get detailed abandoned carts
    const abandonedCarts = await prisma.cart.findMany({
      where: { status: 'ABANDONED' },
      include: {
        items: true
      },
      orderBy: { abandonedAt: 'desc' },
      take: 10, // Show last 10
    });

    if (abandonedCarts.length > 0) {
      console.log('🛒 Recent Abandoned Carts (last 10):');
      console.log('─'.repeat(80));
      
      abandonedCarts.forEach((cart, index) => {
        const itemCount = cart.items.length;
        const itemsText = cart.items.slice(0, 3).map(item => 
          `${item.productName} (${item.quantity}x)`
        ).join(', ');
        const moreItems = itemCount > 3 ? ` +${itemCount - 3} more` : '';
        
        console.log(`\n${index + 1}. Cart ID: ${cart.id}`);
        console.log(`   Status: ${cart.status}`);
        console.log(`   Items: ${itemCount} (${itemsText}${moreItems})`);
        console.log(`   Total: $${cart.totalValue.toFixed(2)}`);
        console.log(`   Checkout Initiated: ${cart.checkoutInitiatedAt?.toISOString() || 'N/A'}`);
        console.log(`   Abandoned At: ${cart.abandonedAt?.toISOString() || 'N/A'}`);
        console.log(`   Session: ${cart.sessionId.substring(0, 20)}...`);
      });
      console.log('\n' + '─'.repeat(80));
    }

    // Get carts still in CHECKOUT_INITIATED (not yet abandoned)
    const pendingCarts = await prisma.cart.findMany({
      where: { 
        status: 'CHECKOUT_INITIATED',
        checkoutInitiatedAt: { not: null }
      },
      select: {
        id: true,
        checkoutInitiatedAt: true,
        totalValue: true,
        items: true,
      },
      orderBy: { checkoutInitiatedAt: 'asc' },
    });

    if (pendingCarts.length > 0) {
      console.log('\n⏱️  Carts Pending Abandonment Detection:');
      console.log('─'.repeat(80));
      
      const now = new Date();
      pendingCarts.forEach((cart, index) => {
        const minutesAgo = Math.floor((now - new Date(cart.checkoutInitiatedAt)) / 60000);
        const willBeAbandoned = minutesAgo >= 30;
        
        console.log(`\n${index + 1}. Cart ID: ${cart.id}`);
        console.log(`   Items: ${cart.items.length}`);
        console.log(`   Total: $${cart.totalValue.toFixed(2)}`);
        console.log(`   Time since checkout: ${minutesAgo} minutes ago`);
        console.log(`   ${willBeAbandoned ? '✅ Ready to be marked abandoned' : '⏳ Not yet (needs 30+ min)'}`);
      });
      console.log('\n' + '─'.repeat(80));
    }

    console.log('\n✅ Check complete!\n');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAbandonedCarts();
