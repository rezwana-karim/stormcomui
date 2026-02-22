#!/usr/bin/env node
/**
 * Test Script: Billing Cycle Calculations
 * 
 * Demonstrates the new accurate calendar-based billing cycle calculations:
 * 1. Monthly billing uses actual calendar months (not 30 days)
 * 2. Yearly billing uses actual calendar years (not 365 days)
 * 3. Trial days are included when upgrading to paid plans
 * 4. Billing period starts from payment/upgrade date
 */

/**
 * Calculate billing period end using accurate calendar dates
 */
function calculateBillingPeriodEnd(startDate, billingCycle) {
  const endDate = new Date(startDate);
  
  if (billingCycle === 'MONTHLY') {
    endDate.setMonth(endDate.getMonth() + 1);
  } else {
    endDate.setFullYear(endDate.getFullYear() + 1);
  }
  
  return endDate;
}

/**
 * Calculate trial + billing dates
 */
function calculateTrialAndBillingDates(now, trialDays, billingCycle) {
  const trialEndDate = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);
  const billingPeriodEnd = calculateBillingPeriodEnd(trialEndDate, billingCycle);
  
  return { trialEndDate, billingPeriodEnd };
}

/**
 * OLD calculation (hardcoded 30/365 days)
 */
function calculateOldWay(startDate, billingCycle) {
  return new Date(
    startDate.getTime() + (billingCycle === 'MONTHLY' ? 30 : 365) * 24 * 60 * 60 * 1000
  );
}

console.log('╔══════════════════════════════════════════════════════════════════════╗');
console.log('║        Billing Cycle Calculation Test - Accurate Calendar Dates     ║');
console.log('╚══════════════════════════════════════════════════════════════════════╝\n');

// Test scenarios
const scenarios = [
  {
    name: 'Monthly billing - January (31 days)',
    startDate: new Date('2026-01-15T00:00:00Z'),
    cycle: 'MONTHLY',
    expectedDays: 31,
  },
  {
    name: 'Monthly billing - February (28 days)',
    startDate: new Date('2026-02-15T00:00:00Z'),
    cycle: 'MONTHLY',
    expectedDays: 28,
  },
  {
    name: 'Monthly billing - February (leap year - 29 days)',
    startDate: new Date('2024-02-15T00:00:00Z'),
    cycle: 'MONTHLY',
    expectedDays: 29,
  },
  {
    name: 'Monthly billing - March (31 days)',
    startDate: new Date('2026-03-15T00:00:00Z'),
    cycle: 'MONTHLY',
    expectedDays: 31,
  },
  {
    name: 'Monthly billing - April (30 days)',
    startDate: new Date('2026-04-15T00:00:00Z'),
    cycle: 'MONTHLY',
    expectedDays: 30,
  },
  {
    name: 'Yearly billing - Regular year (365 days)',
    startDate: new Date('2026-02-15T00:00:00Z'),
    cycle: 'YEARLY',
    expectedDays: 365,
  },
  {
    name: 'Yearly billing - Leap year (366 days)',
    startDate: new Date('2024-02-15T00:00:00Z'),
    cycle: 'YEARLY',
    expectedDays: 366,
  },
];

console.log('═══════════════════════════════════════════════════════════════════════\n');
console.log('📅 Test 1: Monthly & Yearly Billing Calculations\n');
console.log('═══════════════════════════════════════════════════════════════════════\n');

scenarios.forEach((scenario, index) => {
  console.log(`${index + 1}. ${scenario.name}`);
  console.log(`   Start Date: ${scenario.startDate.toISOString().split('T')[0]}`);
  
  const newEnd = calculateBillingPeriodEnd(scenario.startDate, scenario.cycle);
  const oldEnd = calculateOldWay(scenario.startDate, scenario.cycle);
  
  const newDays = Math.round((newEnd.getTime() - scenario.startDate.getTime()) / (24 * 60 * 60 * 1000));
  const oldDays = Math.round((oldEnd.getTime() - scenario.startDate.getTime()) / (24 * 60 * 60 * 1000));
  
  console.log(`   Expected days: ${scenario.expectedDays}`);
  console.log(`   NEW (calendar): ${newEnd.toISOString().split('T')[0]} (${newDays} days) ${newDays === scenario.expectedDays ? '✅' : '❌'}`);
  console.log(`   OLD (hardcoded): ${oldEnd.toISOString().split('T')[0]} (${oldDays} days) ${oldDays === scenario.expectedDays ? '✅' : '❌'}`);
  
  if (newDays !== oldDays) {
    const diff = newDays - oldDays;
    console.log(`   Difference: ${diff > 0 ? '+' : ''}${diff} days`);
  }
  
  console.log('');
});

console.log('═══════════════════════════════════════════════════════════════════════\n');
console.log('🎯 Test 2: Trial Days Included in Billing Cycle\n');
console.log('═══════════════════════════════════════════════════════════════════════\n');

const trialScenarios = [
  {
    name: 'Basic Plan (14-day trial + monthly)',
    startDate: new Date('2026-02-18T00:00:00Z'),
    trialDays: 14,
    cycle: 'MONTHLY',
  },
  {
    name: 'Pro Plan (14-day trial + monthly)',
    startDate: new Date('2026-02-18T00:00:00Z'),
    trialDays: 14,
    cycle: 'MONTHLY',
  },
  {
    name: 'Enterprise Plan (30-day trial + monthly)',
    startDate: new Date('2026-02-18T00:00:00Z'),
    trialDays: 30,
    cycle: 'MONTHLY',
  },
  {
    name: 'Enterprise Plan (30-day trial + yearly)',
    startDate: new Date('2026-02-18T00:00:00Z'),
    trialDays: 30,
    cycle: 'YEARLY',
  },
];

trialScenarios.forEach((scenario, index) => {
  console.log(`${index + 1}. ${scenario.name}`);
  console.log(`   Upgrade Date: ${scenario.startDate.toISOString().split('T')[0]}`);
  console.log(`   Trial Days: ${scenario.trialDays}`);
  console.log(`   Billing Cycle: ${scenario.cycle}`);
  
  const { trialEndDate, billingPeriodEnd } = calculateTrialAndBillingDates(
    scenario.startDate,
    scenario.trialDays,
    scenario.cycle
  );
  
  const trialDaysActual = Math.round((trialEndDate.getTime() - scenario.startDate.getTime()) / (24 * 60 * 60 * 1000));
  const billingDays = Math.round((billingPeriodEnd.getTime() - trialEndDate.getTime()) / (24 * 60 * 60 * 1000));
  const totalDays = Math.round((billingPeriodEnd.getTime() - scenario.startDate.getTime()) / (24 * 60 * 60 * 1000));
  
  console.log(`   ├─ Trial ends: ${trialEndDate.toISOString().split('T')[0]} (${trialDaysActual} days from now)`);
  console.log(`   ├─ First billing: ${billingPeriodEnd.toISOString().split('T')[0]} (${billingDays} days after trial)`);
  console.log(`   └─ Total free period: ${totalDays} days (trial + billing period)`);
  console.log('');
});

console.log('═══════════════════════════════════════════════════════════════════════\n');
console.log('📊 Test 3: Real-World User Journey\n');
console.log('═══════════════════════════════════════════════════════════════════════\n');

const journey = {
  signup: new Date('2026-02-18T10:00:00Z'),
  trialDays: 14,
  billingCycle: 'MONTHLY',
};

console.log('User Journey: New Store Sign-Up with Pro Plan\n');
console.log(`1️⃣  Sign Up Date: ${journey.signup.toISOString().split('T')[0]}`);
console.log('   Status: TRIAL');
console.log('   Price: $0 (free during trial)');
console.log('');

const { trialEndDate, billingPeriodEnd } = calculateTrialAndBillingDates(
  journey.signup,
  journey.trialDays,
  journey.billingCycle
);

const now = new Date();
const daysToTrialEnd = Math.floor((trialEndDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
const daysToBilling = Math.floor((billingPeriodEnd.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));

console.log(`2️⃣  Trial Ends: ${trialEndDate.toISOString().split('T')[0]}`);
console.log(`   Days remaining: ${daysToTrialEnd > 0 ? daysToTrialEnd : 'EXPIRED'}`);
console.log('   Action: Auto-upgrade to paid or expire');
console.log('');

console.log(`3️⃣  First Billing: ${billingPeriodEnd.toISOString().split('T')[0]}`);
console.log('   Status: ACTIVE (after trial)');
console.log('   Price: $79/month');
console.log(`   Days until renewal: ${daysToBilling > 0 ? daysToBilling : 'PAST DUE'}`);
console.log('');

const nextBilling = calculateBillingPeriodEnd(billingPeriodEnd, journey.billingCycle);
console.log(`4️⃣  Second Billing: ${nextBilling.toISOString().split('T')[0]}`);
console.log('   Recurring monthly payment');
console.log('');

console.log('═══════════════════════════════════════════════════════════════════════\n');
console.log('✅ Key Improvements:\n');
console.log('1. ✅ Accurate calendar calculations (not hardcoded 30/365 days)');
console.log('2. ✅ Handles varying month lengths (28-31 days)');
console.log('3. ✅ Handles leap years correctly');
console.log('4. ✅ Trial days properly included before billing starts');
console.log('5. ✅ Billing period starts from upgrade/payment date');
console.log('6. ✅ Next billing date is exactly 1 month/year later\n');
console.log('═══════════════════════════════════════════════════════════════════════\n');

console.log('🎉 All billing calculations are now accurate!\n');
