/**
 * List Recent Payments
 * 
 * Shows all recent payments to help you find your transaction ID
 * 
 * Usage: node list-payments.mjs
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('📋 Recent Payments\n');
  console.log('='.repeat(80));

  // Get all payments
  const payments = await prisma.subPayment.findMany({
    include: {
      subscription: {
        include: {
          store: true,
          plan: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    },
    take: 10
  });

  if (payments.length === 0) {
    console.log('\n❌ No payments found in database');
    await prisma.$disconnect();
    return;
  }

  // Group by status
  const pending = payments.filter(p => p.status === 'PENDING');
  const completed = payments.filter(p => p.status === 'COMPLETED');
  const failed = payments.filter(p => p.status === 'FAILED');

  // Show pending payments first
  if (pending.length > 0) {
    console.log('\n🟡 PENDING PAYMENTS (Waiting for webhook):');
    console.log('-'.repeat(80));
    
    pending.forEach((p, i) => {
      console.log(`\n${i + 1}. Payment ID: ${p.id}`);
      console.log(`   Gateway Transaction: ${p.gatewayTransactionId || 'N/A'}`);
      console.log(`   Amount: ${p.amount} ${p.currency}`);
      console.log(`   Store: ${p.subscription.store.name} (${p.subscription.store.slug})`);
      console.log(`   Target Plan: ${p.subscription.plan.name}`);
      console.log(`   Created: ${p.createdAt.toISOString()}`);
      console.log(`   Gateway: ${p.gateway}`);
      
      if (p.gatewayTransactionId) {
        console.log(`\n   ▶️  To process this payment, run:`);
        console.log(`      node test-webhook-manual.mjs ${p.id}`);
      }
    });
  }

  // Show completed payments
  if (completed.length > 0) {
    console.log('\n\n✅ COMPLETED PAYMENTS:');
    console.log('-'.repeat(80));
    
    completed.forEach((p, i) => {
      console.log(`\n${i + 1}. Payment ID: ${p.id}`);
      console.log(`   Transaction: ${p.gatewayTransactionId || 'N/A'}`);
      console.log(`   Amount: ${p.amount} ${p.currency}`);
      console.log(`   Store: ${p.subscription.store.name}`);
      console.log(`   Plan: ${p.subscription.plan.name}`);
      console.log(`   Completed: ${p.processedAt?.toISOString() || 'N/A'}`);
    });
  }

  // Show failed payments
  if (failed.length > 0) {
    console.log('\n\n❌ FAILED PAYMENTS:');
    console.log('-'.repeat(80));
    
    failed.forEach((p, i) => {
      console.log(`\n${i + 1}. Payment ID: ${p.id}`);
      console.log(`   Amount: ${p.amount} ${p.currency}`);
      console.log(`   Store: ${p.subscription.store.name}`);
      console.log(`   Created: ${p.createdAt.toISOString()}`);
    });
  }

  console.log('\n' + '='.repeat(80));
  console.log(`\nTotal: ${payments.length} payments (${pending.length} pending, ${completed.length} completed, ${failed.length} failed)`);
  
  if (pending.length > 0) {
    console.log('\n💡 TIP: To manually process a pending payment, use:');
    console.log('   node test-webhook-manual.mjs <payment_id>');
    console.log('\n💡 Or find the transaction ID from SSLCommerz dashboard:');
    console.log('   https://sandbox.sslcommerz.com/manage/');
    console.log('   Email: codestromhub@gmail.com');
  }

  await prisma.$disconnect();
}

main().catch(console.error);
