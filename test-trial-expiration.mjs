// test-trial-expiration.mjs
// Script to test trial expiration system

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testTrialSystem() {
  console.log('🧪 Testing Trial Expiration System\n');

  try {
    // Step 1: Find or create a test store with trial subscription
    console.log('📍 Step 1: Finding test store with trial subscription...');
    
    let subscription = await prisma.subscription.findFirst({
      where: {
        status: 'TRIAL',
      },
      include: {
        store: {
          include: {
            staff: {
              include: {
                user: true,
              },
            },
          },
        },
        plan: true,
      },
    });

    if (!subscription) {
      console.log('❌ No trial subscription found. Creating one...');
      
      // Get the free plan
      const freePlan = await prisma.subscriptionPlanModel.findFirst({
        where: { slug: 'free' },
      });

      if (!freePlan) {
        console.log('❌ Free plan not found. Please seed the database first.');
        return;
      }

      // Get a test store
      const store = await prisma.store.findFirst({
        include: {
          staff: {
            include: {
              user: true,
            },
          },
        },
      });

      if (!store) {
        console.log('❌ No store found. Please seed the database first.');
        return;
      }

      // Create trial subscription
      const now = new Date();
      const trialEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

      subscription = await prisma.subscription.create({
        data: {
          storeId: store.id,
          planId: freePlan.id,
          status: 'TRIAL',
          billingCycle: 'MONTHLY',
          currentPrice: 0,
          trialStartedAt: now,
          trialEndsAt: trialEnd,
          autoRenew: true,
        },
        include: {
          store: {
            include: {
              staff: {
                include: {
                  user: true,
                },
              },
            },
          },
          plan: true,
        },
      });

      console.log('✅ Created trial subscription for store:', store.storeName);
    }

    console.log('✅ Found subscription:', {
      storeId: subscription.storeId,
      storeName: subscription.store.storeName,
      status: subscription.status,
      planName: subscription.plan.name,
      trialEndsAt: subscription.trialEndsAt,
    });

    // Step 2: Set trial to expired (set trialEndsAt to yesterday)
    console.log('\n📍 Step 2: Setting trial to expired...');
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const updatedSubscription = await prisma.subscription.update({
      where: { storeId: subscription.storeId },
      data: {
        trialEndsAt: yesterday,
      },
      include: {
        plan: true,
      },
    });

    console.log('✅ Trial set to expired:', {
      storeId: updatedSubscription.storeId,
      trialEndsAt: updatedSubscription.trialEndsAt,
      status: updatedSubscription.status,
    });

    // Step 3: Verify trial status
    console.log('\n📍 Step 3: Checking trial status...');
    
    const now = new Date();
    const isExpired = updatedSubscription.trialEndsAt && new Date(updatedSubscription.trialEndsAt) < now;
    
    console.log('✅ Trial expiration check:', {
      trialEndsAt: updatedSubscription.trialEndsAt,
      currentTime: now,
      isExpired,
      expectedResult: 'true',
      testPassed: isExpired === true,
    });

    // Step 4: Get available paid plans
    console.log('\n📍 Step 4: Fetching available paid plans...');
    
    const plans = await prisma.subscriptionPlanModel.findMany({
      where: {
        isActive: true,
        isPublic: true,
        slug: { not: 'free' },
      },
      orderBy: [
        { tier: 'asc' },
        { monthlyPrice: 'asc' },
      ],
    });

    console.log('✅ Found', plans.length, 'paid plans:');
    plans.forEach((plan) => {
      console.log(`  - ${plan.name} (${plan.tier}): $${plan.monthlyPrice}/mo, $${plan.yearlyPrice}/yr`);
    });

    // Step 5: Test upgrade simulation (don't actually upgrade, just show what would happen)
    console.log('\n📍 Step 5: Simulating upgrade to first paid plan...');
    
    if (plans.length > 0) {
      const targetPlan = plans[0];
      const billingCycle = 'MONTHLY';
      const price = billingCycle === 'YEARLY' ? targetPlan.yearlyPrice : targetPlan.monthlyPrice;

      console.log('✅ Upgrade simulation:', {
        fromPlan: updatedSubscription.plan.name,
        toPlan: targetPlan.name,
        billingCycle,
        price,
        whatWouldChange: {
          status: 'TRIAL → ACTIVE',
          planId: `${updatedSubscription.planId} → ${targetPlan.id}`,
          currentPrice: `$0 → $${price}`,
          trialEndsAt: 'cleared',
        },
      });
    }

    // Step 6: Print test URLs and credentials
    console.log('\n📍 Step 6: Manual Testing Instructions\n');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('🧪 MANUAL TESTING INSTRUCTIONS');
    console.log('═══════════════════════════════════════════════════════════\n');

    console.log('1. Start the dev server:');
    console.log('   npm run dev\n');

    console.log('2. Login with test credentials:');
    const testUser = subscription.store.staff[0]?.user;
    if (testUser) {
      console.log(`   Email: ${testUser.email}`);
      console.log('   Password: (check your test data or use admin@test.com / admin123)\n');
    }

    console.log('3. Test API Endpoints:');
    console.log(`   • Trial Status: http://localhost:3000/api/subscription/trial-status?storeId=${subscription.storeId}`);
    console.log('   • Plans List: http://localhost:3000/api/subscription/plans');
    console.log('   • Upgrade: POST http://localhost:3000/api/subscription/upgrade\n');

    console.log('4. Test Flow:');
    console.log('   a) Go to http://localhost:3000/dashboard');
    console.log('   b) You should see a blocking modal: "Your Trial Has Ended"');
    console.log('   c) Modal should display 3 paid plans (Basic, Pro, Enterprise)');
    console.log('   d) Try to close modal - it should be blocked');
    console.log('   e) Toggle between Monthly/Yearly pricing');
    console.log('   f) Select a plan and click "Choose [Plan Name]"');
    console.log('   g) After upgrade, modal should close and dashboard should be accessible\n');

    console.log('5. Verify Database After Test:');
    console.log(`   • Check subscription status for store ${subscription.storeId}`);
    console.log('   • Should be ACTIVE with new plan');
    console.log('   • trialEndsAt should be null');
    console.log('   • currentPrice should be > 0\n');

    console.log('═══════════════════════════════════════════════════════════');
    console.log('✅ TEST SETUP COMPLETE');
    console.log('═══════════════════════════════════════════════════════════\n');

    console.log('📊 Summary:');
    console.log(`   Store ID: ${subscription.storeId}`);
    console.log(`   Store Name: ${subscription.store.storeName}`);
    console.log(`   Trial Status: EXPIRED (set to ${yesterday.toISOString()})`);
    console.log(`   Available Paid Plans: ${plans.length}`);
    console.log(`   Test User Email: ${testUser?.email || 'N/A'}`);

  } catch (error) {
    console.error('❌ Error during test:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testTrialSystem();
