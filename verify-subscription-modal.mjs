#!/usr/bin/env node

/**
 * Quick verification script for subscription modal integration
 * Run with: node verify-subscription-modal.mjs
 */

import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const checks = [];

// Check 1: Modal component exists
const modalPath = join(__dirname, 'src/components/subscription/subscription-renewal-modal.tsx');
const modalExists = existsSync(modalPath);
checks.push({
  name: 'Subscription Renewal Modal Component',
  status: modalExists ? '✅' : '❌',
  path: modalPath,
  passed: modalExists
});

// Check 2: Dashboard imports modal
const dashboardPath = join(__dirname, 'src/components/dashboard-page-client.tsx');
if (existsSync(dashboardPath)) {
  const dashboardContent = readFileSync(dashboardPath, 'utf-8');
  const hasImport = dashboardContent.includes("from '@/components/subscription/subscription-renewal-modal'");
  const hasComponent = dashboardContent.includes('<SubscriptionRenewalModal');
  
  checks.push({
    name: 'Dashboard Import Statement',
    status: hasImport ? '✅' : '❌',
    detail: hasImport ? 'Import found' : 'Import missing',
    passed: hasImport
  });
  
  checks.push({
    name: 'Dashboard Component Usage',
    status: hasComponent ? '✅' : '❌',
    detail: hasComponent ? 'Component rendered' : 'Component not rendered',
    passed: hasComponent
  });
}

// Check 3: Store approval creates subscription
const approvalPath = join(__dirname, 'src/app/api/admin/store-requests/[id]/approve/route.ts');
if (existsSync(approvalPath)) {
  const approvalContent = readFileSync(approvalPath, 'utf-8');
  const hasImport = approvalContent.includes('createTrialSubscription');
  const hasCall = approvalContent.includes('await createTrialSubscription(');
  
  checks.push({
    name: 'Store Approval - createTrialSubscription Import',
    status: hasImport ? '✅' : '❌',
    detail: hasImport ? 'Import found' : 'Import missing',
    passed: hasImport
  });
  
  checks.push({
    name: 'Store Approval - Subscription Creation Call',
    status: hasCall ? '✅' : '❌',
    detail: hasCall ? 'Function called' : 'Function not called',
    passed: hasCall
  });
}

// Check 4: Billing service exists
const billingServicePath = join(__dirname, 'src/lib/subscription/billing-service.ts');
const billingServiceExists = existsSync(billingServicePath);
checks.push({
  name: 'Billing Service (createTrialSubscription)',
  status: billingServiceExists ? '✅' : '❌',
  path: billingServicePath,
  passed: billingServiceExists
});

// Check 5: Plans seeder exists
const seederPath = join(__dirname, 'prisma/seeds/subscription-plans.mjs');
const seederExists = existsSync(seederPath);
checks.push({
  name: 'Subscription Plans Seeder',
  status: seederExists ? '✅' : '❌',
  path: seederPath,
  passed: seederExists
});

// Check 6: API endpoint exists
const apiPath = join(__dirname, 'src/app/api/subscriptions/current/route.ts');
const apiExists = existsSync(apiPath);
checks.push({
  name: 'Subscriptions API Endpoint',
  status: apiExists ? '✅' : '❌',
  path: apiPath,
  passed: apiExists
});

// Print results
console.log('\n🔍 Subscription Modal Integration Verification\n');
console.log('=' .repeat(60));

checks.forEach((check, index) => {
  console.log(`${index + 1}. ${check.status} ${check.name}`);
  if (check.detail) {
    console.log(`   └─ ${check.detail}`);
  }
  if (check.path && !check.passed) {
    console.log(`   └─ Path: ${check.path}`);
  }
});

console.log('=' .repeat(60));

const allPassed = checks.every(check => check.passed);
console.log('\n📊 Summary:');
console.log(`   Passed: ${checks.filter(c => c.passed).length}/${checks.length}`);
console.log(`   Status: ${allPassed ? '✅ All checks passed!' : '⚠️  Some checks failed'}\n`);

if (allPassed) {
  console.log('✨ Next steps:');
  console.log('   1. Run: node --require dotenv/config prisma/seeds/subscription-plans.mjs');
  console.log('   2. Start dev server: npm run dev');
  console.log('   3. Test store approval flow');
  console.log('   4. Verify modal appears for store owners\n');
} else {
  console.log('⚠️  Please fix the failed checks before proceeding.\n');
}

process.exit(allPassed ? 0 : 1);
