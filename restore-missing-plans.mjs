#!/usr/bin/env node
/**
 * Restore missing subscription plans: Salman and Susmoy
 * 
 * Based on pattern analysis, these appear to be custom/test plans
 * Add them back to the database
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function restoreMissingPlans() {
  try {
    console.log('🔄 Restoring missing subscription plans...\n');

    // Define the missing plans with reasonable defaults
    // If you have specific values, please update them here
    const missingPlans = [
      {
        name: 'Salman',
        slug: 'salman',
        tier: 'CUSTOM',
        monthlyPrice: 50, // Placeholder - adjust as needed
        yearlyPrice: 500,
        description: 'Custom Salman Plan',
        maxProducts: 500,
        maxStaff: 5,
        storageLimitMb: 5000,
        maxOrders: 1000,
        posEnabled: true,
        customDomainEnabled: true,
        apiAccessEnabled: true,
        isPublic: true,
        isActive: true,
        sortOrder: 10,
        badge: null,
        features: JSON.stringify(['Custom Features', 'Priority Support', 'Advanced Analytics']),
        trialDays: 15,
      },
      {
        name: 'Susmoy',
        slug: 'susmoy',
        tier: 'CUSTOM',
        monthlyPrice: 75, // Placeholder - adjust as needed
        yearlyPrice: 750,
        description: 'Custom Susmoy Plan',
        maxProducts: 1000,
        maxStaff: 10,
        storageLimitMb: 10000,
        maxOrders: 5000,
        posEnabled: true,
        customDomainEnabled: true,
        apiAccessEnabled: true,
        isPublic: true,
        isActive: true,
        sortOrder: 11,
        badge: 'Premium',
        features: JSON.stringify(['Advanced Features', '24/7 Support', 'Custom Integration', 'Dedicated Account Manager']),
        trialDays: 30,
      },
    ];

    for (const plan of missingPlans) {
      // Check if plan already exists
      const existing = await prisma.subscriptionPlanModel.findFirst({
        where: { slug: plan.slug }
      });

      if (existing) {
        console.log(`⏭️  Plan "${plan.name}" already exists (ID: ${existing.id})`);
        continue;
      }

      // Create the plan
      const created = await prisma.subscriptionPlanModel.create({
        data: plan
      });

      console.log(`✅ Created plan: "${plan.name}"`);
      console.log(`   ID: ${created.id}`);
      console.log(`   Pricing: ${plan.monthlyPrice} BDT/mo, ${plan.yearlyPrice} BDT/yr`);
      console.log(`   Max Products: ${plan.maxProducts}\n`);
    }

    // Show all plans now
    console.log('\n📊 All subscription plans in database:\n');
    const allPlans = await prisma.subscriptionPlanModel.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }]
    });

    allPlans.forEach((p, i) => {
      console.log(`${i + 1}. ${p.name} (${p.slug})`);
      console.log(`   Tier: ${p.tier}, Pricing: ${p.monthlyPrice} BDT/mo`);
    });

    console.log(`\n✅ Total: ${allPlans.length} plans`);

  } catch (error) {
    console.error('❌ Error restoring plans:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

restoreMissingPlans();
