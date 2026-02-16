/**
 * Manual Webhook Test Script
 * 
 * This script manually processes a completed SSLCommerz payment
 * by simulating what the webhook callback would do.
 * 
 * Usage:
 * 1. Login to https://sandbox.sslcommerz.com/manage/
 * 2. Email: codestromhub@gmail.com
 * 3. Go to Transaction List
 * 4. Find your recent payment
 * 5. Copy the Transaction ID (tran_id)
 * 6. Run: node test-webhook-manual.mjs <transaction_id>
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// SSLCommerz credentials from .env.local
const STORE_ID = 'codes69458c0f36077';
const STORE_PASSWORD = 'codes69458c0f36077@ssl';
const VALIDATION_API = 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php';

async function validatePaymentWithSSLCommerz(transactionId, valId) {
  const params = new URLSearchParams({
    val_id: valId,
    store_id: STORE_ID,
    store_passwd: STORE_PASSWORD,
    format: 'json'
  });

  const response = await fetch(`${VALIDATION_API}?${params}`);
  const data = await response.json();
  
  console.log('\n=== SSLCommerz Validation Response ===');
  console.log(JSON.stringify(data, null, 2));
  
  return data;
}

async function findPaymentRecord(transactionId) {
  const payment = await prisma.subPayment.findFirst({
    where: {
      OR: [
        { gatewayTransactionId: transactionId },
        { id: transactionId }
      ]
    },
    include: {
      subscription: {
        include: {
          store: true,
          plan: true
        }
      }
    }
  });

  return payment;
}

async function upgradeSubscription(payment, validationData) {
  console.log('\n=== Processing Subscription Upgrade ===');
  
  // Update payment status
  await prisma.subPayment.update({
    where: { id: payment.id },
    data: {
      status: 'SUCCESS',
      gatewayResponse: JSON.stringify(validationData),
      paidAt: new Date()
    }
  });
  console.log('✅ Payment status updated to SUCCESS');

  // Upgrade subscription - calculate new period based on billing cycle
  const newPeriodStart = new Date();
  const newPeriodEnd = new Date();
  
  if (payment.subscription.billingCycle === 'MONTHLY') {
    newPeriodEnd.setMonth(newPeriodEnd.getMonth() + 1);
  } else if (payment.subscription.billingCycle === 'YEARLY') {
    newPeriodEnd.setFullYear(newPeriodEnd.getFullYear() + 1);
  }

  await prisma.subscription.update({
    where: { id: payment.subscriptionId },
    data: {
      status: 'ACTIVE',
      currentPeriodStart: newPeriodStart,
      currentPeriodEnd: newPeriodEnd,
      lastPaymentAt: new Date(),
      nextPaymentAt: newPeriodEnd,
      failedPaymentCount: 0
    }
  });
  console.log(`✅ Subscription upgraded to plan: ${payment.subscription.plan.name}`);
  console.log(`✅ Valid until: ${newPeriodEnd.toISOString()}`);

  // Update store subscription status
  await prisma.store.update({
    where: { id: payment.subscription.storeId },
    data: {
      subscriptionStatus: 'ACTIVE'
    }
  });
  console.log('✅ Store subscription updated');

  console.log('\n🎉 Subscription upgrade complete!');
}

async function main() {
  const transactionId = process.argv[2];

  if (!transactionId) {
    console.error('❌ Error: Transaction ID required');
    console.log('\nUsage: node test-webhook-manual.mjs <transaction_id>');
    console.log('\nTo find your transaction ID:');
    console.log('1. Login to https://sandbox.sslcommerz.com/manage/');
    console.log('2. Email: codestromhub@gmail.com');
    console.log('3. Go to Transaction List');
    console.log('4. Find your recent payment');
    console.log('5. Copy the Transaction ID');
    process.exit(1);
  }

  console.log('🔍 Searching for payment record...');
  console.log(`Transaction ID: ${transactionId}`);

  // Find payment in database
  const payment = await findPaymentRecord(transactionId);
  
  if (!payment) {
    console.error(`❌ Payment not found in database: ${transactionId}`);
    console.log('\nTrying to find all pending payments...');
    
    const pendingPayments = await prisma.subPayment.findMany({
      where: {
        status: 'PENDING'
      },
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
      take: 5
    });

    if (pendingPayments.length > 0) {
      console.log('\n📋 Found pending payments:');
      pendingPayments.forEach((p, i) => {
        console.log(`\n${i + 1}. Payment ID: ${p.id}`);
        console.log(`   Gateway Txn: ${p.gatewayTransactionId || 'N/A'}`);
        console.log(`   Amount: ${p.amount} ${p.currency}`);
        console.log(`   Store: ${p.subscription.store.name}`);
        console.log(`   Target Plan: ${p.subscription.plan.name}`);
        console.log(`   Created: ${p.createdAt.toISOString()}`);
      });
      
      console.log('\n💡 Try running with one of these transaction IDs');
    } else {
      console.log('No pending payments found');
    }
    
    await prisma.$disconnect();
    process.exit(1);
  }

  console.log('✅ Payment record found!');
  console.log(`   Payment ID: ${payment.id}`);
  console.log(`   Store: ${payment.subscription.store.name}`);
  console.log(`   Current Status: ${payment.status}`);
  console.log(`   Amount: ${payment.amount} ${payment.currency}`);
  console.log(`   Target Plan: ${payment.subscription.plan.name}`);

  // Check if already processed
  if (payment.status === 'SUCCESS') {
    console.log('\n⚠️  Payment already processed!');
    await prisma.$disconnect();
    return;
  }

  // If we have a val_id, validate with SSLCommerz
  if (payment.gatewayTransactionId) {
    console.log('\n🔐 Validating payment with SSLCommerz...');
    try {
      const validationData = await validatePaymentWithSSLCommerz(
        transactionId,
        payment.gatewayTransactionId
      );

      if (validationData.status === 'VALID' || validationData.status === 'VALIDATED') {
        console.log('✅ Payment validated by SSLCommerz');
        await upgradeSubscription(payment, validationData);
      } else {
        console.error(`❌ Payment validation failed: ${validationData.status}`);
        console.log('Response:', validationData);
      }
    } catch (error) {
      console.error('❌ Validation error:', error.message);
      console.log('\n⚠️  Proceeding with manual upgrade (sandbox testing)...');
      await upgradeSubscription(payment, { manual_test: true });
    }
  } else {
    console.log('\n⚠️  No gateway transaction ID found');
    console.log('Proceeding with manual upgrade...');
    await upgradeSubscription(payment, { manual_test: true });
  }

  await prisma.$disconnect();
}

main().catch(console.error);
