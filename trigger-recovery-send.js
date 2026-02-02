/**
 * Manual Recovery Send Trigger
 * 
 * Manually triggers the recovery message sending process.
 * Use this to test if recovery system is working.
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function triggerRecoverySend() {
  try {
    console.log('=== Triggering Recovery Message Send ===\n');

    // Simulate the cron job
    const { recoveryOrchestrationService } = require('./src/lib/services/cart/recovery-orchestrator.service');

    const startTime = Date.now();
    const result = await recoveryOrchestrationService.processRecoveries();
    const duration = Date.now() - startTime;

    console.log('\n=== Results ===');
    console.log(`Duration: ${duration}ms`);
    console.log(`Carts processed: ${result.cartsProcessed}`);
    console.log(`Messages sent: ${result.messagesSent}`);
    console.log(`Errors: ${result.errors}`);

    if (Object.keys(result.byVendor).length > 0) {
      console.log('\nBy Vendor:');
      Object.entries(result.byVendor).forEach(([storeId, stats]) => {
        console.log(`  ${storeId}: ${stats.sent} sent, ${stats.failed} failed`);
      });
    }

    if (result.messagesSent === 0 && result.cartsProcessed === 0) {
      console.log('\n⚠️  No messages sent. Possible reasons:');
      console.log('1. No abandoned carts ready for recovery');
      console.log('2. Recovery not enabled for any store');
      console.log('3. Already reached daily message limit');
      console.log('4. No recovery channels enabled');
      console.log('\nRun: node check-recovery-config.js to diagnose');
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
  } finally {
    await prisma.$disconnect();
  }
}

triggerRecoverySend();
