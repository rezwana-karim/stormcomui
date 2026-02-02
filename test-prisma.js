/**
 * Test script to verify Prisma client is working
 */

import { prisma } from '@/lib/prisma';

async function testPrismaConnection() {
  try {
    console.log('Testing Prisma connection...');
    
    // Simple test query
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Database connection successful:', result);

    // Test cart model
    const cartCount = await prisma.cart.count();
    console.log('✅ Cart model accessible, total count:', cartCount);

    return true;
  } catch (error) {
    console.error('❌ Prisma connection failed:', error);
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

// Run if this file is executed directly
if (require.main === module) {
  testPrismaConnection();
}

export { testPrismaConnection };