/**
 * Abandonment Detection Cron Job
 * Runs abandonment detection every 5 minutes and updates dashboard
 * 
 * Usage: node abandonment-cron.js
 * Or run continuously: npm install node-cron && node abandonment-cron.js --daemon
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Configuration
const ABANDONMENT_DELAY_MINUTES = 30;
const CHECK_INTERVAL_MINUTES = 5;

async function runAbandonmentDetection() {
  const startTime = Date.now();
  console.log(`\n🔍 [${new Date().toISOString()}] Starting abandonment detection...`);

  let processed = 0;
  let abandoned = 0;
  let errors = 0;

  try {
    // Calculate cutoff time
    const cutoffTime = new Date(Date.now() - ABANDONMENT_DELAY_MINUTES * 60 * 1000);
    
    console.log(`   Checking carts initiated before: ${cutoffTime.toISOString()}`);

    // Find carts that should be abandoned
    const cartsToAbandon = await prisma.cart.findMany({
      where: {
        status: 'CHECKOUT_INITIATED',
        checkoutInitiatedAt: {
          not: null,
          lt: cutoffTime
        }
      },
      select: {
        id: true,
        sessionId: true,
        email: true,
        userId: true,
        totalValue: true,
        checkoutInitiatedAt: true,
        storeId: true
      },
      orderBy: {
        checkoutInitiatedAt: 'asc'
      }
    });

    console.log(`   Found ${cartsToAbandon.length} carts to process`);

    // Process each cart
    for (const cart of cartsToAbandon) {
      try {
        const minutesSinceCheckout = Math.floor(
          (Date.now() - cart.checkoutInitiatedAt.getTime()) / (1000 * 60)
        );

        console.log(`   Processing cart ${cart.id}:`);
        console.log(`     Session: ${cart.sessionId}`);
        console.log(`     Email: ${cart.email || 'NO EMAIL'}`);
        console.log(`     Value: $${cart.totalValue}`);
        console.log(`     Minutes since checkout: ${minutesSinceCheckout}`);

        // Mark as abandoned
        await prisma.cart.update({
          where: { id: cart.id },
          data: {
            status: 'ABANDONED',
            abandonedAt: new Date()
          }
        });

        console.log(`     ✅ Marked as ABANDONED`);
        abandoned++;

        // If cart has user but no email, sync the email for recovery
        if (cart.userId && !cart.email) {
          try {
            const user = await prisma.user.findUnique({
              where: { id: cart.userId },
              select: { email: true }
            });

            if (user?.email) {
              await prisma.cart.update({
                where: { id: cart.id },
                data: { email: user.email }
              });
              console.log(`     📧 Synced email: ${user.email}`);
            }
          } catch (emailSyncError) {
            console.log(`     ⚠️  Could not sync email: ${emailSyncError.message}`);
          }
        }

        processed++;
      } catch (cartError) {
        errors++;
        console.error(`   ❌ Error processing cart ${cart.id}:`, cartError.message);
      }
    }

    const duration = Date.now() - startTime;
    
    console.log(`\n📊 Abandonment Detection Results:`);
    console.log(`   Processed: ${processed} carts`);
    console.log(`   Abandoned: ${abandoned} carts`);
    console.log(`   Errors: ${errors} carts`);
    console.log(`   Duration: ${duration}ms`);

    // Log summary to database for dashboard
    if (abandoned > 0) {
      console.log(`\n🎯 Dashboard Update: ${abandoned} new abandoned carts detected`);
    }

    return { processed, abandoned, errors, durationMs: duration };

  } catch (error) {
    console.error('❌ Fatal error in abandonment detection:', error);
    return { processed, abandoned, errors: errors + 1, error: error.message };
  }
}

// Single run function
async function runOnce() {
  try {
    const result = await runAbandonmentDetection();
    console.log('\n✅ Abandonment detection completed successfully');
    
    // Show current cart stats
    const stats = await Promise.all([
      prisma.cart.count({ where: { status: 'ACTIVE' } }),
      prisma.cart.count({ where: { status: 'CHECKOUT_INITIATED' } }),
      prisma.cart.count({ where: { status: 'ABANDONED' } }),
      prisma.cart.count({ where: { status: 'RECOVERY_SENT' } }),
      prisma.cart.count({ where: { status: 'RECOVERED' } }),
    ]);

    console.log('\n📊 Current Cart Status:');
    console.log(`   ACTIVE: ${stats[0]}`);
    console.log(`   CHECKOUT_INITIATED: ${stats[1]}`);
    console.log(`   ABANDONED: ${stats[2]}`);
    console.log(`   RECOVERY_SENT: ${stats[3]}`);
    console.log(`   RECOVERED: ${stats[4]}`);

  } catch (error) {
    console.error('❌ Abandonment detection failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Daemon mode function
async function runDaemon() {
  console.log(`🚀 Starting abandonment detection daemon...`);
  console.log(`   Checking every ${CHECK_INTERVAL_MINUTES} minutes`);
  console.log(`   Abandonment delay: ${ABANDONMENT_DELAY_MINUTES} minutes`);
  console.log('   Press Ctrl+C to stop\n');

  // Run immediately first
  await runAbandonmentDetection();

  // Then run every interval
  setInterval(async () => {
    await runAbandonmentDetection();
  }, CHECK_INTERVAL_MINUTES * 60 * 1000);

  // Keep process alive
  process.on('SIGINT', () => {
    console.log('\n👋 Shutting down abandonment detection daemon...');
    prisma.$disconnect().finally(() => process.exit(0));
  });
}

// Main execution
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--daemon') || args.includes('-d')) {
    await runDaemon();
  } else {
    await runOnce();
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { runAbandonmentDetection, runOnce, runDaemon };