#!/usr/bin/env node
/**
 * Test subscription upgrade flow
 * Verifies that subscriptions can be upgraded from Free to paid plans
 * 
 * Note: Uses built-in fetch (Node.js 18+), no external dependencies needed
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const BASE_URL = 'http://localhost:3000';

async function testSubscriptionUpgrade() {
  try {
    console.log('🧪 Testing Subscription Upgrade Flow\n');

    // Get an existing store
    const store = await prisma.store.findFirst({
      include: { subscription: { include: { plan: true } } }
    });

    if (!store) {
      console.error('❌ No stores found in database');
      process.exit(1);
    }

    console.log(`📦 Testing with store: "${store.name}" (ID: ${store.id})`);
    console.log(`📊 Current subscription:`);
    if (store.subscription) {
      console.log(`   Plan: ${store.subscription.plan.name}`);
      console.log(`   Status: ${store.subscription.status}`);
      console.log(`   Billing Cycle: ${store.subscription.billingCycle}`);
    } else {
      console.log(`   ❌ NO SUBSCRIPTION FOUND!`);
    }

    // Get available plans
    const plans = await prisma.subscriptionPlanModel.findMany({
      where: { isPublic: true },
      orderBy: { monthlyPrice: 'asc' }
    });

    console.log(`\n📋 Available plans:\n`);
    plans.forEach((plan, i) => {
      console.log(`${i + 1}. ${plan.name} (${plan.slug})`);
      console.log(`   Price: ৳${plan.monthlyPrice}/mo or ৳${plan.yearlyPrice}/yr`);
    });

    // Try upgrading to Basic plan
    const basicPlan = plans.find(p => p.slug === 'basic');
    if (!basicPlan) {
      console.error('❌ Basic plan not found');
      process.exit(1);
    }

    console.log(`\n🚀 Attempting upgrade to "${basicPlan.name}"...\n`);

    // Simulate API request
    const upgradeResponse = await fetch(`${BASE_URL}/api/subscriptions/upgrade`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        planId: basicPlan.id,
        billingCycle: 'MONTHLY',
        gateway: 'sslcommerz'
      })
    });

    const upgradeData = await upgradeResponse.json();

    if (!upgradeResponse.ok) {
      console.error(`❌ Upgrade request failed: ${upgradeResponse.status}`);
      console.error(JSON.stringify(upgradeData, null, 2));
      process.exit(1);
    }

    console.log('✅ Upgrade request successful!\n');
    console.log(JSON.stringify(upgradeData, null, 2));

    // Verify subscription was updated
    console.log(`\n🔍 Verifying subscription...\n`);
    const updatedStore = await prisma.store.findUnique({
      where: { id: store.id },
      include: { subscription: { include: { plan: true } } }
    });

    if (updatedStore?.subscription) {
      console.log(`✅ Plan: ${updatedStore.subscription.plan.name}`);
      console.log(`✅ Status: ${updatedStore.subscription.status}`);
      console.log(`✅ Billing Cycle: ${updatedStore.subscription.billingCycle}`);
      console.log(`✅ Price: ৳${updatedStore.subscription.currentPrice}`);
    }

    console.log('\n✅ Subscription upgrade test completed!');

  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

testSubscriptionUpgrade();
