#!/usr/bin/env node

/**
 * Subscription Plans Seeder
 * 
 * Creates default subscription plans in the database.
 * Run with: node --require dotenv/config prisma/seeds/subscription-plans.mjs
 * 
 * Plans created:
 * - FREE: ₹0/month (trial eligible, basic features)
 * - BASIC: ₹2,999/month (standard features, suitable for small stores)
 * - PRO: ₹7,999/month (advanced features, suitable for growing stores)
 * - ENTERPRISE: ₹19,999/month (premium features, suitable for large stores)
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const plans = [
  {
    name: 'Free Plan',
    slug: 'free',
    tier: 'FREE',
    priceMonthly: 0,
    priceYearly: 0,
    currency: 'BDT',
    isActive: true,
    trialDays: 14,
    features: {
      maxProducts: 50,
      maxStaff: 2,
      maxOrders: 100,
      customDomain: false,
      advancedAnalytics: false,
      prioritySupport: false,
      apiAccess: false,
      whiteLabel: false,
    },
    description: 'Perfect for getting started. Try all features during your 14-day trial.',
    displayOrder: 1,
  },
  {
    name: 'Basic Plan',
    slug: 'basic',
    tier: 'BASIC',
    priceMonthly: 2999,
    priceYearly: 29990, // ~17% discount
    currency: 'BDT',
    isActive: true,
    trialDays: 0,
    features: {
      maxProducts: 500,
      maxStaff: 5,
      maxOrders: 1000,
      customDomain: true,
      advancedAnalytics: false,
      prioritySupport: false,
      apiAccess: false,
      whiteLabel: false,
    },
    description: 'Ideal for small to medium stores. Includes custom domain and increased limits.',
    displayOrder: 2,
  },
  {
    name: 'Pro Plan',
    slug: 'pro',
    tier: 'PRO',
    priceMonthly: 7999,
    priceYearly: 79990, // ~17% discount
    currency: 'BDT',
    isActive: true,
    trialDays: 0,
    features: {
      maxProducts: 5000,
      maxStaff: 20,
      maxOrders: 10000,
      customDomain: true,
      advancedAnalytics: true,
      prioritySupport: true,
      apiAccess: true,
      whiteLabel: false,
    },
    description: 'For growing businesses. Advanced analytics, priority support, and API access.',
    displayOrder: 3,
  },
  {
    name: 'Enterprise Plan',
    slug: 'enterprise',
    tier: 'ENTERPRISE',
    priceMonthly: 19999,
    priceYearly: 199990, // ~17% discount
    currency: 'BDT',
    isActive: true,
    trialDays: 0,
    features: {
      maxProducts: -1, // Unlimited
      maxStaff: -1,    // Unlimited
      maxOrders: -1,   // Unlimited
      customDomain: true,
      advancedAnalytics: true,
      prioritySupport: true,
      apiAccess: true,
      whiteLabel: true,
    },
    description: 'For large enterprises. Unlimited everything, white-label, and dedicated support.',
    displayOrder: 4,
  },
];

async function seedSubscriptionPlans() {
  console.log('🌱 Seeding subscription plans...\n');

  for (const plan of plans) {
    console.log(`📦 Creating ${plan.name} (${plan.tier})...`);
    
    try {
      const existingPlan = await prisma.subscriptionPlanModel.findUnique({
        where: { slug: plan.slug },
      });

      if (existingPlan) {
        console.log(`   ⚠️  Plan already exists (ID: ${existingPlan.id}). Updating...`);
        
        await prisma.subscriptionPlanModel.update({
          where: { id: existingPlan.id },
          data: {
            name: plan.name,
            tier: plan.tier,
            priceMonthly: plan.priceMonthly,
            priceYearly: plan.priceYearly,
            currency: plan.currency,
            isActive: plan.isActive,
            trialDays: plan.trialDays,
            features: plan.features,
            description: plan.description,
            displayOrder: plan.displayOrder,
          },
        });
        
        console.log(`   ✅ Updated successfully!\n`);
      } else {
        const createdPlan = await prisma.subscriptionPlanModel.create({
          data: plan,
        });
        
        console.log(`   ✅ Created successfully (ID: ${createdPlan.id})!\n`);
      }
    } catch (error) {
      console.error(`   ❌ Error processing ${plan.name}:`, error.message);
      console.error(`   Stack: ${error.stack}\n`);
    }
  }

  console.log('✨ Seeding complete!\n');
  
  // Display summary
  const allPlans = await prisma.subscriptionPlanModel.findMany({
    orderBy: { displayOrder: 'asc' },
  });
  
  console.log('📊 Current subscription plans in database:');
  console.log('='.repeat(80));
  allPlans.forEach(p => {
    const monthly = p.priceMonthly === 0 ? 'FREE' : `₹${p.priceMonthly}/mo`;
    const yearly = p.priceYearly === 0 ? '' : ` (₹${p.priceYearly}/yr)`;
    console.log(`${p.displayOrder}. ${p.name} (${p.tier})`);
    console.log(`   Price: ${monthly}${yearly}`);
    console.log(`   Trial: ${p.trialDays} days`);
    console.log(`   Products: ${p.features.maxProducts === -1 ? 'Unlimited' : p.features.maxProducts}`);
    console.log(`   Staff: ${p.features.maxStaff === -1 ? 'Unlimited' : p.features.maxStaff}`);
    console.log(`   Orders: ${p.features.maxOrders === -1 ? 'Unlimited' : p.features.maxOrders}`);
    console.log(`   Features: ${Object.entries(p.features).filter(([, v]) => typeof v === 'boolean' && v).map(([key]) => key).join(', ') || 'Basic'}`);
    console.log('');
  });
  console.log('='.repeat(80));
}

seedSubscriptionPlans()
  .catch((error) => {
    console.error('❌ Fatal error during seeding:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
