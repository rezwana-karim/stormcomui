#!/usr/bin/env node
/**
 * Check and fix missing subscriptions
 * Every store needs an initial subscription record
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixMissingSubscriptions() {
  try {
    console.log('🔍 Checking for stores without subscriptions...\n');

    // Get all stores
    const stores = await prisma.store.findMany({
      select: { id: true, name: true, slug: true }
    });

    console.log(`📊 Total stores: ${stores.length}\n`);

    // Check which stores have subscriptions
    const subscriptions = await prisma.subscription.findMany({
      select: { storeId: true }
    });

    const storesWithSubs = new Set(subscriptions.map(s => s.storeId));

    // Find stores without subscriptions
    const storesWithoutSubs = stores.filter(store => !storesWithSubs.has(store.id));

    if (storesWithoutSubs.length === 0) {
      console.log('✅ All stores have subscriptions!');
      return;
    }

    console.log(`❌ Stores without subscriptions: ${storesWithoutSubs.length}\n`);
    storesWithoutSubs.forEach((store, i) => {
      console.log(`${i + 1}. ${store.name} (${store.slug}) - ID: ${store.id}`);
    });

    // Get the Free plan (default to give new stores)
    const freePlan = await prisma.subscriptionPlanModel.findFirst({
      where: { slug: 'free' }
    });

    if (!freePlan) {
      console.error('❌ ERROR: Free plan not found! Cannot create subscriptions.');
      process.exit(1);
    }

    console.log(`\n✅ Found Free plan (ID: ${freePlan.id})\n`);
    console.log('🔄 Creating initial subscriptions for stores without them...\n');

    // Create subscription for each store
    let created = 0;
    for (const store of storesWithoutSubs) {
      try {
        const now = new Date();
        const trialEnd = new Date(now.getTime() + freePlan.trialDays * 24 * 60 * 60 * 1000);

        const subscription = await prisma.subscription.create({
          data: {
            storeId: store.id,
            planId: freePlan.id,
            status: 'ACTIVE',
            billingCycle: 'MONTHLY',
            currentPrice: freePlan.monthlyPrice,
            trialStartedAt: now,
            trialEndsAt: trialEnd,
            currentPeriodStart: now,
            currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days
            autoRenew: true,
            termsAcceptedAt: now,
            termsVersion: '1.0'
          }
        });

        console.log(`✅ Created subscription for "${store.name}"`);
        console.log(`   ID: ${subscription.id}`);
        console.log(`   Plan: ${freePlan.name}`);
        console.log(`   Status: ${subscription.status}\n`);
        created++;
      } catch (error) {
        console.error(`❌ Failed to create subscription for "${store.name}": ${error.message}`);
      }
    }

    console.log(`\n✅ Successfully created ${created} subscriptions`);

    // Show final summary
    console.log('\n📊 Final status:\n');
    const finalSubs = await prisma.subscription.findMany({
      include: {
        plan: { select: { name: true } },
        store: { select: { name: true, slug: true } }
      }
    });

    finalSubs.forEach((sub, i) => {
      console.log(`${i + 1}. ${sub.store.name} → ${sub.plan.name} (${sub.status})`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

fixMissingSubscriptions();
