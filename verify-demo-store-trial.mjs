#!/usr/bin/env node
/**
 * Verify Demo Store Trial Period
 * 
 * Checks that Demo Store subscription is configured correctly with 30-day trial
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifyDemoStoreTrial() {
  try {
    console.log('🔍 Verifying Demo Store trial period...\n');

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
      process.exit(1);
    }

    console.log('📍 Demo Store Details:');
    console.log(`   Store ID: ${demoStore.id}`);
    console.log(`   Store Name: ${demoStore.name}`);
    console.log(`   Subdomain: ${demoStore.subdomain}`);
    console.log('');

    if (!demoStore.subscription) {
      console.error('❌ Demo Store has no subscription!');
      process.exit(1);
    }

    const sub = demoStore.subscription;
    const now = new Date();

    console.log('📊 Subscription Status:');
    console.log(`   Status: ${sub.status}`);
    console.log(`   Plan: ${sub.plan.name} (${sub.plan.tier})`);
    console.log(`   Price: $${sub.currentPrice}/${sub.billingCycle}`);
    console.log('');

    console.log('⏰ Trial Period:');
    console.log(`   Trial Started: ${sub.trialStartedAt?.toISOString() || 'N/A'}`);
    console.log(`   Trial Ends: ${sub.trialEndsAt?.toISOString() || 'N/A'}`);
    
    if (sub.trialEndsAt) {
      const trialEndDate = new Date(sub.trialEndsAt);
      const totalTrialDays = Math.floor((trialEndDate.getTime() - new Date(sub.trialStartedAt || now).getTime()) / (24 * 60 * 60 * 1000));
      const remainingDays = Math.floor((trialEndDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
      const elapsedDays = totalTrialDays - remainingDays;
      
      console.log(`   Total trial duration: ${totalTrialDays} days`);
      console.log(`   Days elapsed: ${elapsedDays} days`);
      console.log(`   Days remaining: ${remainingDays} days`);
      console.log('');
      
      // Validation
      console.log('✅ Validation Results:');
      
      const checks = [
        {
          name: 'Status is TRIAL',
          pass: sub.status === 'TRIAL',
          actual: sub.status,
          expected: 'TRIAL'
        },
        {
          name: 'Plan is Enterprise',
          pass: sub.plan.tier === 'ENTERPRISE',
          actual: sub.plan.tier,
          expected: 'ENTERPRISE'
        },
        {
          name: 'Total trial is 30 days',
          pass: totalTrialDays === 30,
          actual: `${totalTrialDays} days`,
          expected: '30 days'
        },
        {
          name: 'Trial not expired',
          pass: remainingDays > 0,
          actual: `${remainingDays} days remaining`,
          expected: '> 0 days'
        },
        {
          name: 'Price is $0 during trial',
          pass: sub.currentPrice === 0,
          actual: `$${sub.currentPrice}`,
          expected: '$0'
        },
      ];
      
      let allPassed = true;
      checks.forEach(check => {
        const icon = check.pass ? '✅' : '❌';
        console.log(`   ${icon} ${check.name}`);
        if (!check.pass) {
          console.log(`      Expected: ${check.expected}`);
          console.log(`      Actual: ${check.actual}`);
          allPassed = false;
        }
      });
      
      console.log('');
      
      if (allPassed) {
        console.log('🎉 All checks passed! Demo Store trial is configured correctly.');
        console.log('');
        console.log('📱 Test Login:');
        console.log(`   URL: http://demo-store.localhost:3000`);
        console.log(`   Email: admin@demo-store.stormcom.local`);
        console.log(`   Expected: Dashboard shows "${remainingDays} days remaining"`);
      } else {
        console.log('⚠️  Some checks failed. Please review the configuration.');
        process.exit(1);
      }
    } else {
      console.error('❌ No trial end date set!');
      process.exit(1);
    }

  } catch (error) {
    console.error('❌ Error verifying Demo Store trial:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

verifyDemoStoreTrial();
