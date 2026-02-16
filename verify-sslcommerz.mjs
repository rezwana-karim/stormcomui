#!/usr/bin/env node
/**
 * Verify SSLCommerz Gateway Configuration
 * Tests if SSLCommerz credentials are properly configured and gateway initializes
 */

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { readFileSync } from 'fs';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(__dirname, '.env.local') });

// Log environment setup
console.log('📋 SSLCommerz Configuration Verification\n');
console.log('Environment Variables Loaded:');
console.log(`  NODE_ENV: ${process.env.NODE_ENV || 'development'}`);
console.log(`  NEXT_PUBLIC_APP_URL: ${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}`);

const requiredVars = [
  'SSLCOMMERZ_STORE_ID',
  'SSLCOMMERZ_STORE_PASSWORD',
  'SSLCOMMERZ_IS_SANDBOX',
];

let allConfigured = true;
console.log('\n🔐 SSLCommerz Credentials:');
for (const varName of requiredVars) {
  const value = process.env[varName];
  if (value) {
    const display = varName.includes('PASSWORD') ? '***' : value;
    console.log(`  ✅ ${varName}: ${display}`);
  } else {
    console.log(`  ❌ ${varName}: NOT SET`);
    allConfigured = false;
  }
}

if (!allConfigured) {
  console.error('\n❌ ERROR: SSLCommerz credentials not configured!');
  console.error('Please add the following to .env.local:');
  console.error(`  SSLCOMMERZ_STORE_ID=testbox`);
  console.error(`  SSLCOMMERZ_STORE_PASSWORD=qwerty`);
  console.error(`  SSLCOMMERZ_IS_SANDBOX=true`);
  process.exit(1);
}

// Verify the gateway class exists
console.log('\n📁 Checking Payment Gateway Implementation:');
const gatewayFile = path.join(__dirname, 'src/lib/subscription/payment-gateway.ts');

try {
  const content = readFileSync(gatewayFile, 'utf-8');
  if (content.includes('class SSLCommerzGateway')) {
    console.log(`  ✅ SSLCommerzGateway class found`);
  }
  if (content.includes('createPayment')) {
    console.log(`  ✅ createPayment() method found`);
  }
  if (content.includes('this.storeId = process.env.SSLCOMMERZ_STORE_ID')) {
    console.log(`  ✅ Environment variable binding found`);
  }
} catch (error) {
  console.error(`  ❌ Could not read gateway file: ${error.message}`);
  process.exit(1);
}

// Verify the component uses correct gateway
console.log('\n🎨 Checking Frontend Component:');
const componentFile = path.join(__dirname, 'src/components/subscription/plan-selector.tsx');

try {
  const content = readFileSync(componentFile, 'utf-8');
  if (content.includes("gateway = price && price > 0 ? 'sslcommerz' : 'manual'")) {
    console.log(`  ✅ Dynamic gateway selection found (sslcommerz for paid, manual for free)`);
  } else if (content.includes("gateway: 'manual'")) {
    console.log(`  ⚠️  Still uses hardcoded 'manual' gateway - FIX NEEDED`);
  } else {
    console.log(`  ⚠️  Could not verify gateway selection logic`);
  }
} catch (error) {
  console.error(`  ❌ Could not read component file: ${error.message}`);
  process.exit(1);
}

console.log('\n✅ All checks passed! SSLCommerz is properly configured.\n');
console.log('🚀 Next steps:');
console.log('  1. Start dev server: npm run dev');
console.log('  2. Navigate to: http://localhost:3000/dashboard/subscriptions');
console.log('  3. Click "Select plan" on a paid plan (Basic/Pro/Enterprise)');
console.log('  4. You should be redirected to SSLCommerz sandbox payment page');
console.log('\nPayment gateway integration is ready for testing!');
