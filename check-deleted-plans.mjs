#!/usr/bin/env node
/**
 * Check for soft-deleted subscription plans
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkDeletedPlans() {
  try {
    console.log('🔍 Checking for soft-deleted subscription plans...\n');

   // Query the raw database for all plans including deleted ones
    const allPlans = await prisma.$queryRaw`
      SELECT id, name, slug, tier, "monthlyPrice", "yearlyPrice", 
             "isActive", "deletedAt", "createdAt", "updatedAt"
      FROM "subscription_plans"
      ORDER BY "createdAt" ASC
    `;

    console.log(`📊 All plans in database (including deleted):\n`);
    if (allPlans.length === 0) {
      console.log('❌ No plans found in database!');
    } else {
      allPlans.forEach((plan, i) => {
        const status = plan.deletedAt ? '🗑️ DELETED' : '✅ ACTIVE';
        console.log(`${i + 1}. ${plan.name} (${plan.slug})`);
        console.log(`   ${status} | Tier: ${plan.tier}`);
        console.log(`   Pricing: ${plan.monthlyPrice} BDT/mo, ${plan.yearlyPrice} BDT/yr`);
        if (plan.deletedAt) {
          console.log(`   Deleted at: ${plan.deletedAt}`);
        }
        console.log('');
      });
    }

    // Search for "salman" and "susmoy" anywhere in the database
    console.log('\n🔎 Searching for "salman" and "susmoy" in all tables...\n');
    
    try {
      const salmanInPlans = await prisma.$queryRaw`
        SELECT * FROM "subscription_plans" 
        WHERE name ILIKE '%salman%' OR slug ILIKE '%salman%'
      `;
      if (salmanInPlans.length > 0) {
        console.log('✅ Found "salman" in plans table:');
        console.log(JSON.stringify(salmanInPlans, null, 2));
      } else {
        console.log('❌ "salman" not found in plans table');
      }
    } catch (e) {
      console.log(`⚠️  Could not query plans table: ${e.message}`);
    }

  } catch (error) {
    console.error('❌ Error checking plans:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkDeletedPlans();
