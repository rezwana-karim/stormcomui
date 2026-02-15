// Create payment configuration for all stores
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function createAllPaymentConfigs() {
  try {
    console.log('🔧 Creating payment configurations for all stores...\n');

    // Get all organizations with stores
    const organizations = await prisma.organization.findMany({
      include: {
        stores: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        paymentConfigurations: {
          where: {
            gateway: 'SSLCOMMERZ',
          },
        },
      },
    });

    console.log(`📦 Found ${organizations.length} organizations\n`);

    const storeId = process.env.SSLCOMMERZ_STORE_ID || 'codes69458c0f36077';
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD || 'codes69458c0f36077@ssl';

    for (const org of organizations) {
      console.log(`\n📦 Organization: ${org.name} (${org.id})`);
      console.log(`   Stores: ${org.stores.map(s => s.name).join(', ')}`);
      
      const hasSSLCommerz = org.paymentConfigurations.some(c => c.gateway === 'SSLCOMMERZ');
      
      if (hasSSLCommerz) {
        console.log('   ✅ Already has SSLCommerz configuration');
      } else {
        console.log('   ➕ Creating SSLCommerz configuration...');
        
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
        
        console.log(`   ✅ Created configuration: ${config.id}`);
      }
    }

    console.log('\n🎉 All organizations now have SSLCommerz payment configuration!');
    console.log('\n📝 Summary:');
    
    const allConfigs = await prisma.paymentConfiguration.findMany({
      where: {
        gateway: 'SSLCOMMERZ',
      },
      include: {
        organization: {
          select: {
            name: true,
          },
        },
      },
    });
    
    allConfigs.forEach(config => {
      console.log(`   ✅ ${config.organization.name}: ${config.isActive ? 'Active' : 'Inactive'}, ${config.isTestMode ? 'Test Mode' : 'Live Mode'}`);
    });

    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ Error:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

createAllPaymentConfigs();
