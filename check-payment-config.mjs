// Check SSLCommerz payment configuration
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkPaymentConfig() {
  try {
    console.log('🔍 Checking SSLCommerz payment configuration...\n');

    const configs = await prisma.paymentConfiguration.findMany({
      where: {
        gateway: 'SSLCOMMERZ',
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (configs.length === 0) {
      console.log('❌ No SSLCommerz payment configuration found!');
      console.log('\n📝 Need to create payment configuration. Example:');
      console.log(`
await prisma.paymentConfiguration.create({
  data: {
    organizationId: 'your-org-id',
    gateway: 'SSLCOMMERZ',
    isActive: true,
    isTestMode: true,
    config: {
      storeId: process.env.SSLCOMMERZ_STORE_ID,
      storePassword: process.env.SSLCOMMERZ_STORE_PASSWORD,
    },
  },
});
      `);
    } else {
      console.log(`✅ Found ${configs.length} SSLCommerz configuration(s):\n`);
      configs.forEach((config, index) => {
        console.log(`${index + 1}. Organization: ${config.organization.name}`);
        console.log(`   - Active: ${config.isActive ? '✅' : '❌'}`);
        console.log(`   - Test Mode: ${config.isTestMode ? '✅' : '❌'}`);
        console.log(`   - Config:`, JSON.stringify(config.config, null, 2));
        console.log('');
      });
    }

    // Check environment variables
    console.log('\n🔧 Environment Variables:');
    console.log(`   SSLCOMMERZ_STORE_ID: ${process.env.SSLCOMMERZ_STORE_ID ? '✅ Set' : '❌ Not set'}`);
    console.log(`   SSLCOMMERZ_STORE_PASSWORD: ${process.env.SSLCOMMERZ_STORE_PASSWORD ? '✅ Set' : '❌ Not set'}`);
    console.log(`   SSLCOMMERZ_IS_SANDBOX: ${process.env.SSLCOMMERZ_IS_SANDBOX || 'not set (defaults to true)'}`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkPaymentConfig();
