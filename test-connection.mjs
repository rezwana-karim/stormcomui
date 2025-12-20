import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testConnection() {
  try {
    console.log('Testing database connection...');
    const count = await prisma.user.count();
    console.log('✅ Connected! Users:', count);
    
    // Test a simple query
    const user = await prisma.user.findFirst();
    console.log('✅ First user:', user ? user.email : 'No users found');
    
  } catch (error) {
    console.error('❌ Connection error:', error.message);
    console.error('Full error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();
