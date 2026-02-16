/**
 * Check Database Structure
 * See what tables actually exist
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Checking Database Structure\n');
  
  try {
    // Check what tables exist
    const tables = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `;
    
    console.log('📋 Tables in database:');
    tables.forEach((t, i) => {
      console.log(`${i + 1}. ${t.table_name}`);
    });
    
    console.log('\n🔍 Checking subscriptions table structure...');
    const subColumns = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'subscriptions'
      ORDER BY ordinal_position
    `;
    
    console.log('\n📋 Subscriptions table columns:');
    subColumns.forEach(c => {
      console.log(`   - ${c.column_name}: ${c.data_type}${c.is_nullable === 'NO' ? ' (required)' : ''}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
