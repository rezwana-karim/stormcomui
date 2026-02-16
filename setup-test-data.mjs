#!/usr/bin/env node

/**
 * Test Database Setup Script
 * Creates test data for subscription modal testing
 */

import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function setupTestData() {
  console.log('🧪 Setting up test data for subscription modal testing...\n');

  try {
    // 1. Get or create FREE plan
    console.log('📦 Getting FREE plan...');
    const freePlan = await prisma.subscriptionPlanModel.findFirst({
      where: { slug: 'free', isActive: true }
    });

    if (!freePlan) {
      throw new Error('FREE plan not found. Run seed first: node --require dotenv/config prisma/seeds/subscription-plans.mjs');
    }
    console.log(`   ✅ Found FREE plan (ID: ${freePlan.id})\n`);

    // 2. Create test user  
    console.log('👤 Creating test user...');
    
    const user = await prisma.user.upsert({
      where: { email: 'storeowner@test.com' },
      update: {
        accountStatus: 'APPROVED',
        emailVerified: new Date(),
      },
      create: {
        email: 'storeowner@test.com',
        name: 'Test Store Owner',
        emailVerified: new Date(),
        accountStatus: 'APPROVED',
      }
    });
    console.log(`   ✅ Test user created/found (ID: ${user.id})\n`);

    // 3. Create test organization
    console.log('🏢 Creating test organization...');
    const organization = await prisma.organization.upsert({
      where: { slug: 'test-org' },
      update: {},
      create: {
        name: 'Test Organization',
        slug: 'test-org',
      }
    });
    console.log(`   ✅ Test organization created/found (ID: ${organization.id})\n`);

    // 4. Create test store
    console.log('🏪 Creating test store...');
    const store = await prisma.store.upsert({
      where: { slug: 'test-store' },
      update: {},
      create: {
        name: 'Test Store',
        slug: 'test-store',
        email: 'storeowner@test.com',
        description: 'Test store for subscription modal testing',
        organizationId: organization.id,
        subscriptionPlan: 'FREE',
        subscriptionStatus: 'ACTIVE',
      }
    });
    console.log(`   ✅ Test store created/found (ID: ${store.id})\n`);

    // 5. Create test subscription with trial
    console.log('📅 Creating test subscription with trial...');
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 14);

    const subscription = await prisma.subscription.upsert({
      where: { storeId: store.id },
      update: {},
      create: {
        storeId: store.id,
        planId: freePlan.id,
        status: 'TRIAL',
        trialEndsAt,
        trialStartedAt: new Date(),
        currentPeriodStart: new Date(),
        currentPeriodEnd: trialEndsAt,
        currentPrice: 0,
        billingCycle: 'MONTHLY',
        autoRenew: true,
      }
    });
    console.log(`   ✅ Test subscription created (ID: ${subscription.id})\n`);

    // 6. Create user membership
    console.log('🤝 Creating user membership...');
    const membership = await prisma.membership.upsert({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId: organization.id
        }
      },
      update: {},
      create: {
        userId: user.id,
        organizationId: organization.id,
        role: 'OWNER'
      }
    });
    console.log(`   ✅ Membership created (ID: ${membership.id})\n`);

    console.log('✨ Test data setup complete!\n');
    console.log('📋 Test Account Details:');
    console.log(`   Email: storeowner@test.com`);
    console.log(`   Password: TestPassword123!`);
    console.log(`   Store: ${store.name} (${store.slug})`);
    console.log(`   Store ID: ${store.id}`);
    console.log(`   Subscription Status: ${subscription.status}`);
    console.log(`   Trial Ends At: ${trialEndsAt.toLocaleDateString()}`);
    console.log(`   Days Remaining: 14`);
    console.log('\n🧪 Next steps:');
    console.log('   1. Log in with the test account');
    console.log('   2. Select the test store from the dashboard');
    console.log('   3. Modal should NOT show (14 days remaining)');
    console.log('   4. Update trial end date in DB to test modal:');
    console.log(`      UPDATE "Subscription" SET "trialEndsAt" = NOW() + INTERVAL '2 days' WHERE "storeId" = '${store.id}';`);
    console.log('\n');

  } catch (error) {
    console.error('❌ Error setting up test data:', error.message);
    if (error.message.includes('FREE plan not found')) {
      console.log('\n💡 Solution: Run the seeder first:');
      console.log('   node --require dotenv/config prisma/seeds/subscription-plans.mjs\n');
    }
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

setupTestData();
