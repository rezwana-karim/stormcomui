// Direct database query test using Prisma Client directly
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['query', 'error', 'warn'],
});

async function testOrderTable() {
  console.log('🔬 Testing Order table access...\n');
  
  try {
    // Test 1: Try to count orders
    console.log('Test 1: Counting orders...');
    const count = await prisma.order.count();
    console.log(`✅ Total orders: ${count}\n`);
    
    // Test 2: Try findFirst with our exact query
    console.log('Test 2: Testing findFirst with storeId + orderNumber...');
    const testResult = await prisma.order.findFirst({
      where: {
        storeId: 'test-store-id',
        orderNumber: 'TEST-001',
      },
    });
    console.log(`✅ FindFirst succeeded: ${testResult ? 'found' : 'not found'}\n`);
    
    // Test 3: List recent orders
    console.log('Test 3: Listing recent orders...');
    const orders = await prisma.order.findMany({
      take: 3,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        storeId: true,
        status: true,
        createdAt: true,
      }
    });
    console.log(`✅ Found ${orders.length} recent orders`);
    orders.forEach(o => console.log(`  - ${o.orderNumber} (${o.status})`));
    
  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error('Code:', error.code);
    console.error('Meta:', JSON.stringify(error.meta, null, 2));
    console.error('\nFull error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testOrderTable();
