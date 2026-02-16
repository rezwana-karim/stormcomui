/**
 * Check Database Payments - Simple Query
 * Directly query without includes to avoid schema issues
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('📋 Checking Payments Table\n');
  
  try {
    // Try raw query first to see what's actually in the database
    const rawPayments = await prisma.$queryRaw`
      SELECT 
        id,
        "subscriptionId",
        amount,
        currency,
        status,
        gateway,
        "gatewayTransactionId",
        "createdAt"
      FROM sub_payments
      ORDER BY "createdAt" DESC
      LIMIT 10
    `;
    
    if (rawPayments.length === 0) {
      console.log('❌ NO PAYMENTS FOUND IN DATABASE\n');
      console.log('This means:');
      console.log('1. You did not create a payment record when clicking "Select plan"');
      console.log('2. The payment never reached your backend');
      console.log('   3. Check if dev server was running when you clicked the button\n');
      
      // Check subscriptions
      const subs = await prisma.$queryRaw`
        SELECT id, "storeId", "planId", status, "billingCycle"
        FROM subscriptions
        LIMIT 5
      `;
      
      console.log(`Found ${subs.length} subscriptions in database`);
      if (subs.length > 0) {
        console.log('\n📋 Subscriptions:');
        subs.forEach((s, i) => {
          console.log(`${i + 1}. ID: ${s.id}`);
          console.log(`   Store: ${s.storeId}`);
          console.log(`   Plan: ${s.planId}`);
          console.log(`   Status: ${s.status}`);
        });
      }
    } else {
      console.log(`✅ Found ${rawPayments.length} payments:\n`);
      
      rawPayments.forEach((p, i) => {
        console.log(`${i + 1}. Payment ID: ${p.id}`);
        console.log(`   Gateway Txn: ${p.gatewayTransactionId || 'N/A'}`);
        console.log(`   Amount: ${p.amount} ${p.currency}`);
        console.log(`   Status: ${p.status}`);
        console.log(`   Gateway: ${p.gateway}`);
        console.log(`   Created: ${p.createdAt.toISOString()}`);
        console.log('');
      });
      
      const pending = rawPayments.filter(p => p.status === 'PENDING');
      if (pending.length > 0) {
        console.log(`\n💡 To manually process a payment, run:`);
        console.log(`   node test-webhook-manual.mjs <payment_id>`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\nFull error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
