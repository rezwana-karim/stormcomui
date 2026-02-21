#!/usr/bin/env node
/**
 * Fix Demo Store Trial Period
 * 
 * Changes Demo Store from ACTIVE (Pro plan) to TRIAL (Enterprise plan with 30 days)
 * This script safely updates the existing Demo Store subscription.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixDemoStoreTrial() {
  try {
    console.log('🔧 Fixing Demo Store trial period...\n');

    // Find Demo Store
    const demoStore = await prisma.store.findFirst({
      where: { name: 'Demo Store' },
      include: {
        subscription: {
          include: { plan: true }
        }
      }
    });

    if (!demoStore) {
      console.error('❌ Demo Store not found!');
      console.log('   Run: npm run prisma:migrate:dev && node prisma/seed.mjs');
      process.exit(1);
    }

    console.log(`📍 Found Demo Store: ${demoStore.id}`);
    console.log(`   Current status: ${demoStore.subscription?.status || 'NO SUBSCRIPTION'}`);
    console.log(`   Current plan: ${demoStore.subscription?.plan.name || 'NONE'}`);
    
    if (demoStore.subscription) {
      const remainingDays = demoStore.subscription.trialEndsAt 
        ? Math.floor((new Date(demoStore.subscription.trialEndsAt).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
        : demoStore.subscription.currentPeriodEnd
          ? Math.floor((new Date(demoStore.subscription.currentPeriodEnd).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
          : 0;
      
      console.log(`   Days remaining: ${remainingDays}`);
    }
    
    console.log('');

    // Find Enterprise plan
    const enterprisePlan = await prisma.subscriptionPlanModel.findFirst({
      where: { tier: 'ENTERPRISE' }
    });

    if (!enterprisePlan) {
      console.error('❌ Enterprise plan not found!');
      process.exit(1);
    }

    console.log(`📦 Enterprise Plan: ${enterprisePlan.name}`);
    console.log(`   Trial days: ${enterprisePlan.trialDays}`);
    console.log('');

    // Calculate new trial dates
    const now = new Date();
    const trialEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    console.log('⏰ New Trial Period:');
    console.log(`   Start: ${now.toISOString()}`);
    console.log(`   End: ${trialEnd.toISOString()}`);
    console.log(`   Duration: 30 days`);
    console.log('');

    // Update subscription
    if (demoStore.subscription) {
      const updated = await prisma.subscription.update({
        where: { id: demoStore.subscription.id },
        data: {
          planId: enterprisePlan.id,
          status: 'TRIAL',
          currentPrice: 0,
          trialStartedAt: now,
          trialEndsAt: trialEnd,
          currentPeriodStart: null,
          currentPeriodEnd: null,
          nextPaymentAt: null,
          autoRenew: true,
          cancelAtPeriodEnd: false,
        },
        include: { plan: true }
      });

      // Log the change
      await prisma.subscriptionLog.create({
        data: {
          subscriptionId: updated.id,
          changeType: 'TRIAL_STARTED',
          fromStatus: demoStore.subscription.status,
          toStatus: 'TRIAL',
          fromPlanId: demoStore.subscription.planId,
          toPlanId: enterprisePlan.id,
          reason: 'Admin fix: Changed Demo Store to 30-day Enterprise trial',
          performedByRole: 'system',
        }
      });

      console.log('✅ Demo Store subscription updated successfully!\n');
      console.log('📊 New subscription details:');
      console.log(`   Status: ${updated.status}`);
      console.log(`   Plan: ${updated.plan.name} (${updated.plan.tier})`);
      console.log(`   Trial ends: ${updated.trialEndsAt?.toISOString()}`);
      console.log(`   Days remaining: 30 days`);
      console.log('');

    } else {
      // Create new subscription
      const created = await prisma.subscription.create({
        data: {
          storeId: demoStore.id,
          planId: enterprisePlan.id,
          status: 'TRIAL',
          billingCycle: 'MONTHLY',
          currentPrice: 0,
          trialStartedAt: now,
          trialEndsAt: trialEnd,
          autoRenew: true,
          termsAcceptedAt: now,
          termsVersion: '1.0',
        },
        include: { plan: true }
      });

      console.log('✅ Demo Store subscription created successfully!\n');
      console.log('📊 New subscription details:');
      console.log(`   Status: ${created.status}`);
      console.log(`   Plan: ${created.plan.name} (${created.plan.tier})`);
      console.log(`   Trial ends: ${created.trialEndsAt?.toISOString()}`);
      console.log(`   Days remaining: 30 days`);
      console.log('');
    }

    console.log('🎉 Fix completed successfully!');
    console.log('');
    console.log('🔍 To verify:');
    console.log('   1. Login to Demo Store: admin@demo-store.stormcom.local');
    console.log('   2. Check dashboard subscription banner');
    console.log('   3. Should show "30 days remaining" (or 29 if a day has passed)');
    console.log('');

  } catch (error) {
    console.error('❌ Error fixing Demo Store trial:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

fixDemoStoreTrial();
