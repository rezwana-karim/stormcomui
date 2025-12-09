#!/usr/bin/env node
/**
 * PostgreSQL Migration Script for Production Deployment (Prisma v6)
 * 
 * This script runs the PostgreSQL migrations and generates Prisma Client.
 * Designed to run in Vercel's build environment.
 * 
 * Usage: node scripts/migrate-postgres.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting PostgreSQL migration (Prisma v6)...');

// Check if DATABASE_URL is set
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('❌ Error: DATABASE_URL environment variable is not set');
  process.exit(1);
}

// Verify it's a PostgreSQL connection
if (!databaseUrl.startsWith('postgresql://') && !databaseUrl.startsWith('postgres://')) {
  console.error('❌ Error: DATABASE_URL must be a PostgreSQL connection string');
  console.error('   Current value starts with:', databaseUrl.substring(0, 20));
  process.exit(1);
}

console.log('✅ PostgreSQL DATABASE_URL detected');

try {
  // Step 1: Generate Prisma Client
  console.log('\n📦 Step 1: Generating Prisma Client...');
  try {
    execSync('npx prisma generate', {
      stdio: 'inherit',
      cwd: path.join(__dirname, '..'),
    });
    console.log('✅ Prisma Client generated successfully');
  } catch (generateError) {
    console.error('❌ Failed to generate Prisma Client:', generateError.message);
    throw new Error('Prisma Client generation failed');
  }

  // Step 2: Push schema to database
  console.log('\n🔄 Step 2: Pushing schema to database...');
  
  try {
    // Use db push for initial deployment
    execSync('npx prisma db push --accept-data-loss --skip-generate', {
      stdio: 'inherit',
      cwd: path.join(__dirname, '..'),
    });
    console.log('✅ Database schema pushed successfully');
  } catch (pushError) {
    console.error('❌ Error pushing schema:', pushError.message);
    
    // Try migrate deploy as fallback
    console.log('\n🔄 Step 2b: Attempting prisma migrate deploy as fallback...');
    try {
      execSync('npx prisma migrate deploy', {
        stdio: 'inherit',
        cwd: path.join(__dirname, '..'),
      });
      console.log('✅ Migrations deployed successfully');
    } catch (migrateError) {
      console.error('❌ Error deploying migrations:', migrateError.message);
      throw migrateError;
    }
  }

  console.log('\n✅ Migration completed successfully!');
  console.log('   Your database is ready for production use.');
  
} catch (error) {
  console.error('\n❌ Migration failed:', error.message);
  console.error('\nTroubleshooting:');
  console.error('1. Verify DATABASE_URL is correctly set in Vercel environment variables');
  console.error('2. Ensure the PostgreSQL database exists and is accessible');
  console.error('3. Check that the database user has proper permissions');
  console.error('4. Review the error message above for specific issues');
  process.exit(1);
}
