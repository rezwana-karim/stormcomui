/**
 * Check Recovery Dashboard Data
 * 
 * This script checks what data is currently in the database
 * that should appear on the recovery dashboard.
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('\n=== RECOVERY DASHBOARD DATA CHECK ===\n');
  
  // Get storeId
  const store = await prisma.store.findFirst({
    select: { id: true, name: true }
  });
  
  if (!store) {
    console.log('❌ No store found');
    return;
  }
  
  const storeId = store.id;
  console.log(`Store: ${store.name} (${storeId})\n`);
  
  // Get today's date for real-time metrics
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  console.log('=== REAL-TIME METRICS (What Dashboard Shows) ===\n');
  
  // Active abandoned carts
  const abandonedCarts = await prisma.cart.findMany({
    where: { storeId, status: 'ABANDONED' },
    select: {
      id: true,
      status: true,
      email: true,
      totalValue: true,
      abandonedAt: true,
      checkoutInitiatedAt: true,
    }
  });
  
  console.log(`Active Abandoned Carts: ${abandonedCarts.length}`);
  if (abandonedCarts.length > 0) {
    abandonedCarts.forEach((cart, i) => {
      console.log(`  ${i + 1}. ${cart.email || 'No email'} - $${cart.totalValue.toFixed(2)}`);
      console.log(`     Abandoned: ${cart.abandonedAt?.toISOString() || 'Not set'}`);
      console.log(`     Checkout Initiated: ${cart.checkoutInitiatedAt?.toISOString() || 'Not set'}`);
    });
  } else {
    console.log('  ⚠️  No abandoned carts found!');
  }
  console.log();
  
  // Pending recovery messages
  const pendingMessages = await prisma.recoveryMessage.count({
    where: { storeId, status: 'PENDING' }
  });
  console.log(`Pending Recovery Messages: ${pendingMessages}`);
  console.log();
  
  // Today's recovered carts
  const todayRecovered = await prisma.cart.findMany({
    where: {
      storeId,
      status: { in: ['RECOVERED', 'CONVERTED'] },
      recoveredAt: { gte: today }
    },
    select: {
      id: true,
      status: true,
      totalValue: true,
      recoveredAt: true,
    }
  });
  
  console.log(`Today's Recovered Carts: ${todayRecovered.length}`);
  if (todayRecovered.length > 0) {
    todayRecovered.forEach((cart, i) => {
      console.log(`  ${i + 1}. ${cart.status} - $${cart.totalValue.toFixed(2)}`);
      console.log(`     Recovered: ${cart.recoveredAt?.toISOString() || 'Not set'}`);
    });
  }
  
  const todayRevenue = todayRecovered.reduce((sum, cart) => sum + cart.totalValue, 0);
  console.log(`Today's Recovered Revenue: $${todayRevenue.toFixed(2)}`);
  console.log();
  
  // ===================================================================
  // HISTORICAL DATA (For Charts/Trends)
  // ===================================================================
  
  console.log('=== RECOVERY MESSAGES (All Time) ===\n');
  
  const allMessages = await prisma.recoveryMessage.findMany({
    where: { storeId },
    orderBy: { sentAt: 'desc' },
    take: 10,
    select: {
      id: true,
      channel: true,
      status: true,
      sentAt: true,
      deliveredAt: true,
      clickedAt: true,
    }
  });
  
  console.log(`Total Recovery Messages Sent: ${allMessages.length}`);
  if (allMessages.length > 0) {
    console.log('\nRecent messages:');
    allMessages.forEach((msg, i) => {
      console.log(`  ${i + 1}. ${msg.channel} - ${msg.status}`);
      console.log(`     Sent: ${msg.sentAt.toISOString()}`);
      if (msg.deliveredAt) console.log(`     Delivered: ${msg.deliveredAt.toISOString()}`);
      if (msg.clickedAt) console.log(`     Clicked: ${msg.clickedAt.toISOString()}`);
    });
  } else {
    console.log('  ⚠️  No recovery messages sent yet!');
  }
  console.log();
  
  // ===================================================================
  // CART STATUS BREAKDOWN
  // ===================================================================
  
  console.log('=== CART STATUS BREAKDOWN (Last 30 Days) ===\n');
  
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const cartsByStatus = await prisma.cart.groupBy({
    by: ['status'],
    where: {
      storeId,
      updatedAt: { gte: thirtyDaysAgo }
    },
    _count: { status: true },
  });
  
  cartsByStatus.forEach(group => {
    console.log(`  ${group.status}: ${group._count.status}`);
  });
  console.log();
  
  // ===================================================================
  // RECOVERY ANALYTICS (Aggregated Daily Data)
  // ===================================================================
  
  console.log('=== RECOVERY ANALYTICS (Aggregated Daily Data) ===\n');
  
  const analytics = await prisma.recoveryAnalytics.findMany({
    where: { storeId },
    orderBy: { date: 'desc' },
    take: 7,
    select: {
      date: true,
      abandonedCarts: true,
      abandonedValue: true,
      recoveryMessagesSent: true,
      recoveryMessagesDelivered: true,
      recoveryClicks: true,
      recoveryConversions: true,
      recoveredValue: true,
    }
  });
  
  if (analytics.length > 0) {
    console.log('Last 7 days of aggregated data:');
    analytics.forEach(day => {
      const date = new Date(day.date);
      console.log(`\n  Date: ${date.toLocaleDateString()}`);
      console.log(`    Abandoned: ${day.abandonedCarts} carts ($${day.abandonedValue.toFixed(2)})`);
      console.log(`    Messages: ${day.recoveryMessagesSent} sent, ${day.recoveryMessagesDelivered} delivered`);
      console.log(`    Clicks: ${day.recoveryClicks}`);
      console.log(`    Recovered: ${day.recoveryConversions} carts ($${day.recoveredValue.toFixed(2)})`);
    });
  } else {
    console.log('  ⚠️  No aggregated analytics data found!');
    console.log('  💡 Run the aggregate-analytics cron job to generate historical data.');
  }
  console.log();
  
  // ===================================================================
  // DIAGNOSIS
  // ===================================================================
  
  console.log('=== DIAGNOSIS ===\n');
  
  if (abandonedCarts.length === 0) {
    console.log('⚠️  ISSUE: No abandoned carts exist');
    console.log('   Reason: All test carts were deleted by cleanup script');
    console.log('   Solution: Run setup-test-recovery-data.js to create test carts');
  }
  
  if (allMessages.length === 0) {
    console.log('⚠️  ISSUE: No recovery messages have been sent');
    console.log('   Reason: EmailRecoveryService not implemented OR no abandoned carts to recover');
    console.log('   Solution: See RECOVERY_NOT_WORKING_ANALYSIS.md for implementation guide');
  }
  
  if (analytics.length === 0) {
    console.log('⚠️  ISSUE: No aggregated analytics data');
    console.log('   Reason: Cron job has not run OR no recovery activity to aggregate');
    console.log('   Solution: Charts will show "No data" until recovery messages are sent');
  }
  
  if (abandonedCarts.length > 0 && allMessages.length === 0) {
    console.log('⚠️  ISSUE: Abandoned carts exist but no recovery messages sent');
    console.log('   Reason: Recovery cron job not running OR email service not implemented');
    console.log('   Solution: Run trigger-recovery-send.js to manually test recovery');
  }
  
  if (abandonedCarts.length === 0 && allMessages.length === 0 && analytics.length === 0) {
    console.log('✅ EXPECTED: Dashboard is empty because:');
    console.log('   1. All test carts were deleted');
    console.log('   2. No recovery messages have ever been sent');
    console.log('   3. No historical data exists');
    console.log('\n   This is NORMAL after cleanup. Dashboard will show data once:');
    console.log('   - New abandoned carts are created (setup-test-recovery-data.js)');
    console.log('   - Recovery messages are sent (after EmailRecoveryService is implemented)');
  }
}

main()
  .catch((error) => {
    console.error('Error:', error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
