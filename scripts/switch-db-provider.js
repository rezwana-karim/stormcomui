#!/usr/bin/env node
/**
 * DEPRECATED: This script is no longer used.
 * 
 * This project now exclusively uses PostgreSQL with Prisma v6.
 * SQLite support has been removed.
 * 
 * To configure your database, set the DATABASE_URL environment variable
 * to your PostgreSQL connection string:
 *   DATABASE_URL="postgresql://user:password@host:5432/dbname"
 */

console.log('⚠️  DEPRECATED: Database provider switching is no longer supported.');
console.log('');
console.log('This project now exclusively uses PostgreSQL with Prisma v6.');
console.log('');
console.log('To configure your database, set DATABASE_URL to your PostgreSQL connection:');
console.log('  DATABASE_URL="postgresql://user:password@host:5432/dbname"');
console.log('');
process.exit(1);
