// Create SSLCommerz Payment Configuration
// Run: node create-payment-config.mjs

import { PrismaClient } from '@prisma/client';
import 'dotenv/config';

const prisma = new PrismaClient();

async function createPaymentConfig() {
  try {
    console.log('🔧 Creating SSLCommerz Payment Configuration...\n');

    // Check if config already exists
    const existing = await prisma.paymentConfiguration.findFirst({
      where: {
        gateway: 'SSLCOMMERZ',
      },
    });

    if (existing) {
      console.log('✅ SSLCommerz configuration already exists!');
      console.log(`   Organization ID: ${existing.organizationId}`);
      console.log(`   Active: ${existing.isActive}`);
      console.log(`   Test Mode: ${existing.isTestMode}`);
      console.log(`   Config:`, existing.config);
      await prisma.$disconnect();
      return;
    }

    // Get first organization
    const org = await prisma.organization.findFirst({
      select: {
        id: true,
        name: true,
      },
    });

    if (!org) {
      console.error('❌ No organization found!');
      console.log('\n📝 Please create an organization first or sign up a user.');
      await prisma.$disconnect();
      process.exit(1);
    }

    console.log(`📦 Using organization: ${org.name} (${org.id})`);

    // Get credentials from environment
    const storeId = process.env.SSLCOMMERZ_STORE_ID;
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

    if (!storeId || !storePassword) {
      console.error('❌ Missing SSLCommerz credentials in .env.local');
      console.log('\n📝 Add these to .env.local:');
      console.log('   SSLCOMMERZ_STORE_ID="your-store-id"');
      console.log('   SSLCOMMERZ_STORE_PASSWORD="your-password"');
      await prisma.$disconnect();
      process.exit(1);
    }

    // Create payment configuration
    const config = await prisma.paymentConfiguration.create({
      data: {
        organizationId: org.id,
        gateway: 'SSLCOMMERZ',
        isActive: true,
        isTestMode: true,
        config: {
          storeId: storeId,
          storePassword: storePassword,
        },
      },
    });

    console.log('\n✅ Payment configuration created successfully!');
    console.log(`   ID: ${config.id}`);
    console.log(`   Organization: ${org.name}`);
    console.log(`   Gateway: ${config.gateway}`);
    console.log(`   Active: ${config.isActive}`);
    console.log(`   Test Mode: ${config.isTestMode}`);
    console.log(`   Store ID: ${storeId}`);
    console.log('\n🎉 SSLCommerz is now configured and ready to use!');
    console.log('\n📝 Next steps:');
    console.log('   1. Start dev server: npm run dev');
    console.log('   2. Go to checkout: http://localhost:3000/store/acme-store');
    console.log('   3. Select "Credit/Debit Card (SSLCommerz)" payment method');
    console.log('   4. Complete order - should redirect to SSLCommerz gateway');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createPaymentConfig();
