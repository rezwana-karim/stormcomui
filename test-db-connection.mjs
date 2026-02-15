import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testConnection() {
  try {
    console.log('🔍 Testing database connection...');
    
    // Simple query to test connection
    const storesCount = await prisma.store.count();
    console.log(`✅ SUCCESS: Connected to database!`);
    console.log(`📊 Found ${storesCount} stores in database`);
    
    // List stores
    const stores = await prisma.store.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        organizationId: true,
      },
      take: 5,
    });
    
    console.log('\n📋 Stores:');
    stores.forEach(store => {
      console.log(`  - ${store.name} (${store.slug}) [Org: ${store.organizationId}]`);
    });
    
  } catch (error) {
    console.error('❌ ERROR:', error.message);
    if (error.message.includes('planLimitReached')) {
      console.error('\n⚠️  Still using Prisma Accelerate URL!');
      console.error('   The DATABASE_URL is pointing to Accelerate instead of direct connection.');
    }
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();
