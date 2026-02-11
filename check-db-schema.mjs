// Check actual database schema
import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

async function checkDatabaseSchema() {
  console.log('🔍 Checking database schema...\n');
  
  try {
    // Check Order table columns
    const result = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'Order'
      AND table_schema = 'public'
      ORDER BY ordinal_position;
    `;
    
    console.log('📊 Order table columns in DATABASE:');
    console.log(JSON.stringify(result, null, 2));
    
    // Count orders
    const orderCount = await prisma.order.count();
    console.log(`\n✅ Total orders in database: ${orderCount}`);
    
    // Check if we can query orders
    const testQuery = await prisma.order.findMany({
      take: 1,
      select: {
        id: true,
        orderNumber: true,
        createdAt: true,
      }
    });
    
    console.log('\n✅ Can query orders successfully');
    if (testQuery.length > 0) {
      console.log('Sample order:', testQuery[0]);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Code:', error.code);
    console.error('Meta:', error.meta);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabaseSchema();
