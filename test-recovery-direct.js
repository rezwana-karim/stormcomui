/**
 * Direct Recovery Test
 * Tests recovery message generation directly
 * 
 * Usage: node test-recovery-direct.js
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testRecoveryDirect() {
  console.log('🔍 Testing recovery message generation directly...\n');

  try {
    // First, check for abandoned carts that should have recovery messages
    const abandonedCarts = await prisma.cart.findMany({
      where: {
        status: 'ABANDONED',
        email: {
          not: null // Only carts with email addresses
        },
        // Only carts that don't already have recovery messages
        recoveryMessages: {
          none: {}
        }
      },
      include: {
        items: {
          take: 5 // Just get a few items for display
        },
        recoveryMessages: true
      },
      orderBy: {
        abandonedAt: 'desc'
      },
      take: 10
    });

    console.log(`📧 Found ${abandonedCarts.length} abandoned carts eligible for recovery:`);
    console.log('─'.repeat(80));

    if (abandonedCarts.length === 0) {
      console.log('❌ No abandoned carts found that need recovery messages.');
      console.log('   This could mean:');
      console.log('   - No carts are abandoned yet');
      console.log('   - All abandoned carts already have recovery messages sent');
      console.log('   - Customer data is missing for abandoned carts');
      
      // Let's check all abandoned carts regardless of recovery status
      const allAbandoned = await prisma.cart.findMany({
        where: { status: 'ABANDONED' },
        include: {
          recoveryMessages: true
        },
        orderBy: { abandonedAt: 'desc' },
        take: 5
      });
      
      console.log(`\n🔍 All abandoned carts (${allAbandoned.length}):`);
      allAbandoned.forEach((cart, index) => {
        console.log(`${index + 1}. Cart ${cart.id}:`);
        console.log(`   Email: ${cart.email || 'NO EMAIL'}`);
        console.log(`   Recovery messages: ${cart.recoveryMessages.length}`);
        console.log(`   Value: $${cart.totalValue}`);
        console.log(`   Abandoned: ${cart.abandonedAt?.toISOString() || 'No timestamp'}`);
        console.log('');
      });
      
      await prisma.$disconnect();
      return;
    }

    // Process each cart for recovery
    for (const cart of abandonedCarts) {
      console.log(`\n📧 Processing cart ${cart.id}:`);
      console.log(`   Email: ${cart.email || 'No email'}`);
      console.log(`   Items: ${cart.items.length}`);
      console.log(`   Value: $${cart.totalValue}`);
      console.log(`   Abandoned: ${cart.abandonedAt?.toISOString()}`);

      if (!cart.email) {
        console.log(`   ⚠️  Skipping - No email available`);
        continue;
      }

      // Create a recovery message
      try {
        const recoveryMessage = await prisma.recoveryMessage.create({
          data: {
            cartId: cart.id,
            storeId: cart.storeId,
            channel: 'EMAIL',
            status: 'PENDING',
            scheduledFor: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes from now
            subject: `Don't forget your cart! ${cart.items.length} item${cart.items.length > 1 ? 's' : ''} waiting for you`,
            templateId: 'cart-abandonment-email-v1'
          }
        });

        console.log(`   ✅ Created recovery message ${recoveryMessage.id}`);
        console.log(`   📅 Scheduled for: ${recoveryMessage.scheduledAt?.toISOString()}`);

        // Update cart status to indicate recovery was sent
        await prisma.cart.update({
          where: { id: cart.id },
          data: { 
            status: 'RECOVERY_SENT',
            updatedAt: new Date()
          }
        });

        console.log(`   📊 Updated cart status to RECOVERY_SENT`);

      } catch (error) {
        console.error(`   ❌ Error creating recovery message: ${error.message}`);
      }
    }

    // Final summary
    const recoveryCounts = await Promise.all([
      prisma.recoveryMessage.count({ where: { status: 'PENDING' } }),
      prisma.recoveryMessage.count({ where: { status: 'SENT' } }),
      prisma.cart.count({ where: { status: 'RECOVERY_SENT' } }),
    ]);

    console.log('\n📊 Recovery Summary:');
    console.log(`   Pending messages: ${recoveryCounts[0]}`);
    console.log(`   Sent messages: ${recoveryCounts[1]}`);
    console.log(`   Carts with recovery sent: ${recoveryCounts[2]}`);

    console.log('\n✅ Recovery test complete!');

  } catch (error) {
    console.error('❌ Error during recovery test:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testRecoveryDirect().catch(console.error);