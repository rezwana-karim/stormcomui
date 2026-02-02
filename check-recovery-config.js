/**
 * Check Recovery Configuration
 * 
 * Checks if abandoned cart recovery is properly configured.
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkRecoveryConfig() {
  try {
    console.log('=== Abandoned Cart Recovery Configuration Check ===\n');

    // Check if VendorRecoveryConfig table exists and has data
    const configs = await prisma.vendorRecoveryConfig.findMany();

    if (configs.length === 0) {
      console.log('❌ NO RECOVERY CONFIGURATIONS FOUND');
      console.log('\nThis is the problem! You need to configure recovery settings.');
      console.log('\nHow to fix:');
      console.log('1. Go to Dashboard → Recovery Settings');
      console.log('2. Enable recovery for your store(s)');
      console.log('3. Configure channels (Messenger, Email, SMS)');
      console.log('4. Set delay timings and message limits\n');
      return;
    }

    console.log(`Found ${configs.length} vendor configuration(s):\n`);

    configs.forEach((config, idx) => {
      console.log(`\n${idx + 1}. Store ID: ${config.storeId}`);
      console.log(`   Overall Enabled: ${config.isEnabled ? '✅ YES' : '❌ NO'}`);
      
      console.log('\n   Channels:');
      console.log(`   - Messenger: ${config.enableMessenger ? '✅' : '❌'}`);
      console.log(`   - Email: ${config.enableEmail ? '✅' : '❌'}`);
      console.log(`   - SMS: ${config.enableSms ? '✅' : '❌'}`);
      
      console.log('\n   Timing (minutes):');
      console.log(`   - Abandonment delay: ${config.abandonmentDelayMinutes}`);
      console.log(`   - First reminder: ${config.firstReminderDelayMinutes}`);
      console.log(`   - Second reminder: ${config.secondReminderDelayMinutes}`);
      
      console.log('\n   Limits:');
      console.log(`   - Max messages/day: ${config.maxMessagesPerDay}`);
      console.log(`   - Max messages/user: ${config.maxMessagesPerUser}`);
      console.log(`   - Max recovery attempts: ${config.maxRecoveryAttempts}`);
      
      console.log('\n   Discount:');
      console.log(`   - Enabled: ${config.enableDiscount ? '✅' : '❌'}`);
      if (config.enableDiscount) {
        console.log(`   - Type: ${config.discountType}`);
        console.log(`   - Value: ${config.discountValue}`);
        console.log(`   - Expiry: ${config.discountExpiryHours} hours`);
      }
    });

    // Check for abandoned carts
    const abandonedCarts = await prisma.cart.count({
      where: {
        status: 'ABANDONED'
      }
    });

    console.log(`\n\n=== Cart Status ===`);
    console.log(`Abandoned carts ready for recovery: ${abandonedCarts}`);

    // Check recovery messages sent
    const messagesSent = await prisma.recoveryMessage.count({
      where: {
        status: 'SENT'
      }
    });

    const messagesPending = await prisma.recoveryMessage.count({
      where: {
        status: 'PENDING'
      }
    });

    const messagesFailed = await prisma.recoveryMessage.count({
      where: {
        status: 'FAILED'
      }
    });

    console.log(`\n=== Recovery Messages ===`);
    console.log(`Sent: ${messagesSent}`);
    console.log(`Pending: ${messagesPending}`);
    console.log(`Failed: ${messagesFailed}`);

    if (messagesSent === 0 && abandonedCarts > 0) {
      console.log('\n⚠️  WARNING: You have abandoned carts but no recovery messages sent!');
      
      // Check if any configs are enabled
      const enabledConfigs = configs.filter(c => c.isEnabled);
      if (enabledConfigs.length === 0) {
        console.log('\n❌ ISSUE: Recovery is NOT enabled for any store');
        console.log('   → Enable recovery in Dashboard → Recovery Settings');
      } else {
        const enabledChannels = enabledConfigs.some(c => 
          c.enableMessenger || c.enableEmail || c.enableSms
        );
        if (!enabledChannels) {
          console.log('\n❌ ISSUE: No recovery channels enabled (Messenger/Email/SMS)');
          console.log('   → Enable at least one channel in Recovery Settings');
        } else {
          console.log('\n❌ ISSUE: Configuration looks OK but cron job might not be running');
          console.log('   → Make sure the send-recovery cron job is being called');
          console.log('   → Test manually: node trigger-recovery-send.js');
        }
      }
    }

  } catch (error) {
    if (error.code === 'P2021') {
      console.error('\n❌ ERROR: VendorRecoveryConfig table does not exist in database');
      console.error('   → Run database migration: npm run prisma:migrate:dev');
    } else {
      console.error('\n❌ Error:', error.message);
    }
  } finally {
    await prisma.$disconnect();
  }
}

checkRecoveryConfig();
