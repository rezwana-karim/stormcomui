#!/usr/bin/env node
/**
 * Query current subscription plans in database
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkPlans() {
  try {
    console.log('📊 Checking current subscription plans in database...\n');
    
    const plans = await prisma.subscriptionPlanModel.findMany({
      orderBy: { createdAt: 'asc' }
    });
    
    if (plans.length === 0) {
      console.log('❌ No subscription plans found in database!\n');
    } else {
      console.log(`✅ Found ${plans.length} subscription plans:\n`);
      plans.forEach((plan, i) => {
        console.log(`${i + 1}. ${plan.name} (ID: ${plan.id})`);
        console.log(`   Tier: ${plan.tier}`);
        console.log(`   Pricing: ${plan.monthlyPrice} BDT/mo, ${plan.yearlyPrice} BDT/yr`);
        console.log(`   Max Products: ${plan.maxProducts}`);
        console.log(`   Active: ${plan.isActive}`);
        console.log('');
      });
    }
    
    // Check if "salman" or "susmoy" plans exist
    console.log('\n🔍 Searching for "salman" and "susmoy" plans...');
    const salman = await prisma.subscriptionPlanModel.findMany({
      where: { name: { contains: 'salman', mode: 'insensitive' } }
    });
    const susmoy = await prisma.subscriptionPlanModel.findMany({
      where: { name: { contains: 'susmoy', mode: 'insensitive' } }
    });
    
    if (salman.length > 0) {
      console.log(`✅ Found "salman" plan: ${salman[0].name}`);
    } else {
      console.log('❌ "salman" plan NOT found - MISSING');
    }
    
    if (susmoy.length > 0) {
      console.log(`✅ Found "susmoy" plan: ${susmoy[0].name}`);
    } else {
      console.log('❌ "susmoy" plan NOT found - MISSING');
    }
    
  } catch (error) {
    console.error('❌ Error checking plans:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkPlans();
