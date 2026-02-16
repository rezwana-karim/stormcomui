/**
 * Check Subscription Status for Payments
 * See if SUCCESS payments actually upgraded subscriptions
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Checking Subscription Status for Payments\n');
  console.log('='.repeat(80));
  
  // Get all payments with their subscriptions
  const payments = await prisma.$queryRaw`
    SELECT 
      p.id as payment_id,
      p."subscriptionId",
      p.amount,
      p.currency,
      p.status as payment_status,
      p."gatewayTransactionId",
      p."createdAt" as payment_date,
      s.status as subscription_status,
      s."currentPeriodStart",
      s."currentPeriodEnd",
      s."lastPaymentAt",
      s."storeId",
      st.name as store_name,
      st.slug as store_slug
    FROM sub_payments p
    JOIN subscriptions s ON p."subscriptionId" = s.id
    JOIN "Store" st ON s."storeId" = st.id
    ORDER BY p."createdAt" DESC
    LIMIT 10
  `;

  if (payments.length === 0) {
    console.log('\n❌ No payments found');
    await prisma.$disconnect();
    return;
  }

  payments.forEach((p, i) => {
    console.log(`\n${i + 1}. Store: ${p.store_name} (${p.store_slug})`);
    console.log(`   Payment ID: ${p.payment_id}`);
    console.log(`   Gateway Txn: ${p.gatewayTransactionId || 'N/A'}`);
    console.log(`   Amount: ${p.amount} ${p.currency}`);
    console.log(`   Payment Status: ${p.payment_status}`);
    console.log(`   Payment Date: ${p.payment_date.toISOString()}`);
    console.log(`   ---`);
    console.log(`   Subscription Status: ${p.subscription_status}`);
    console.log(`   Current Period: ${p.currentPeriodStart?.toISOString() || 'N/A'} → ${p.currentPeriodEnd?.toISOString() || 'N/A'}`);
    console.log(`   Last Payment: ${p.lastPaymentAt?.toISOString() || 'N/A'}`);
    
    // Check if subscription was upgraded
    if (p.payment_status === 'SUCCESS' && p.subscription_status === 'ACTIVE' && p.lastPaymentAt) {
      console.log(`   ✅ SUBSCRIPTION WAS UPGRADED`);
    } else if (p.payment_status === 'SUCCESS' && p.subscription_status !== 'ACTIVE') {
      console.log(`   ⚠️  PAYMENT SUCCESS BUT SUBSCRIPTION NOT ACTIVE!`);
    } else if (p.payment_status === 'PENDING') {
      console.log(`   ⏳ Payment still pending - needs webhook callback`);
    }
  });

  console.log('\n' + '='.repeat(80));
  
  const successPayments = payments.filter(p => p.payment_status === 'SUCCESS');
  const pendingPayments = payments.filter(p => p.payment_status === 'PENDING');
  const upgradedSubs = payments.filter(p => 
    p.payment_status === 'SUCCESS' && 
    p.subscription_status === 'ACTIVE' &&
    p.lastPaymentAt
  );

  console.log(`\n📊 Summary:`);
  console.log(`   Total Payments: ${payments.length}`);
  console.log(`   SUCCESS Payments: ${successPayments.length}`);
  console.log(`   PENDING Payments: ${pendingPayments.length}`);
  console.log(`   Upgraded Subscriptions: ${upgradedSubs.length}`);
  
  if (pendingPayments.length > 0) {
    console.log(`\n💡 To process PENDING payments:`);
    pendingPayments.forEach(p => {
      console.log(`   node test-webhook-manual.mjs ${p.payment_id}`);
    });
  }

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});
