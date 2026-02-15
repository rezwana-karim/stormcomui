// Check if payment setup is correct
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkSetup() {
  try {
    console.log('🔍 Checking payment setup...\n');

    // Get stores
    const stores = await prisma.store.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        organizationId: true,
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    console.log('📦 Stores:', stores.length);
    stores.forEach(store => {
      console.log(`   - ${store.name} (${store.slug})`);
      console.log(`     Organization: ${store.organization.name} (${store.organizationId})`);
    });

    // Get payment configurations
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

    console.log('\n💳 Payment Configurations:', configs.length);
    configs.forEach(config => {
      console.log(`   - Organization: ${config.organization.name} (${config.organizationId})`);
      console.log(`     Gateway: ${config.gateway}`);
      console.log(`     Active: ${config.isActive ? '✅' : '❌'}`);
      console.log(`     Test Mode: ${config.isTestMode ? '✅' : '❌'}`);
      console.log(`     Config:`, config.config);
    });

    // Check if organizations match
    console.log('\n🔍 Checking if store organizations match payment config organizations...');
    for (const store of stores) {
      const matchingConfig = configs.find(c => c.organizationId === store.organizationId);
      if (matchingConfig) {
        console.log(`   ✅ ${store.name}: Has matching payment config`);
      } else {
        console.log(`   ❌ ${store.name}: NO matching payment config for org ${store.organizationId}`);
        console.log(`      Available configs are for: ${configs.map(c => c.organizationId).join(', ')}`);
      }
    }

    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ Error:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

checkSetup();
