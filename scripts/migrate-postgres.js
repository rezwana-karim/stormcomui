#!/usr/bin/env node
/**
 * PostgreSQL Migration Script for Production Deployment
 * 
 * This script runs the PostgreSQL migrations and generates Prisma Client.
 * Designed to run in Vercel's build environment.
 * 
 * Usage: node scripts/migrate-postgres.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting PostgreSQL migration...');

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
  // Proactively check migration status and only attempt a --rolled-back resolve
  // when the migration is actually in a failed state. This avoids Prisma P3012
  // when the migration is not failed and prevents noisy errors in the build log.
  const knownMigrations = [
    '20251205014330_add_discount_codes_and_webhooks',
    '20251213000000_add_payment_attempt_inventory_reservation_fulfillment',
  ];

  console.log('\n🧹 Checking known migration statuses before attempting resolves...');

  const checkMigrationStatus = (migrationName) => {
    try {
      const out = execSync(`npx prisma migrate status --schema=prisma/schema.prisma --json`, {
        cwd: path.join(__dirname, '..'),
        encoding: 'utf8',
      });
      try {
        const data = JSON.parse(out);
        // Prisma's JSON shape can vary between versions; look in a few likely places
        const candidates = data.migrations || data.appliedMigrations || data.history || [];
        for (const m of candidates) {
          if (!m) continue;
          const name = m.migrationName || m.migrationId || m.name || m.id;
          if (!name) continue;
          if (name === migrationName) return m;
        }
      } catch (parseErr) {
        // If JSON parse fails, fallthrough and return null
        return null;
      }
    } catch (err) {
      // If migrate status fails (e.g., older Prisma without --json), return null
      return null;
    }
    return null;
  };

  knownMigrations.forEach((migrationName) => {
    const statusEntry = checkMigrationStatus(migrationName);
    if (statusEntry) {
      const statusText = (statusEntry.status || '').toString().toLowerCase();
      const failed = statusText.includes('failed') || statusEntry.failed === true || statusEntry.rolledBack === false && statusEntry.applied === false;
      if (failed) {
        console.log(`\n🧩 Migration ${migrationName} appears failed — attempting --rolled-back resolve`);
        try {
          execSync(`npx prisma migrate resolve --rolled-back ${migrationName} --schema=prisma/schema.prisma`, {
            stdio: 'inherit',
            cwd: path.join(__dirname, '..'),
          });
        } catch (resolveError) {
          console.warn(`⚠️  Unable to resolve migration ${migrationName}: ${resolveError.message}`);
        }
      } else {
        console.log(`ℹ️  Migration ${migrationName} is not in a failed state (status: ${statusEntry.status || 'unknown'}) — skipping rolled-back resolve`);
      }
    } else {
      console.log(`⚠️  Could not determine status for ${migrationName}; skipping pre-resolve to avoid P3012`);
    }
  });

  // Step 1: Generate Prisma Client from PostgreSQL schema
  console.log('\n📦 Step 1: Generating Prisma Client...');
  try {
    execSync('npx prisma generate --schema=prisma/schema.prisma', {
      stdio: 'inherit',
      cwd: path.join(__dirname, '..'),
    });
    console.log('✅ Prisma Client generated successfully');
  } catch (generateError) {
    console.error('❌ Failed to generate Prisma Client:', generateError.message);
    throw new Error('Prisma Client generation failed');
  }

  // Step 2: Run Prisma migrate deploy (if using Prisma migrations)
  console.log('\n🔄 Step 2: Running Prisma migrations...');
  
  // Check if there's a migration_lock.toml and if it's for SQLite
  const migrationLockPath = path.join(__dirname, '..', 'prisma', 'migrations', 'migration_lock.toml');
  let skipPrismaMigrate = false;
  
  if (fs.existsSync(migrationLockPath)) {
    const lockContent = fs.readFileSync(migrationLockPath, 'utf8');
    if (lockContent.includes('provider = "sqlite"')) {
      console.log('⚠️  Detected SQLite migrations in prisma/migrations directory');
      console.log('   Skipping prisma migrate deploy (incompatible with PostgreSQL)');
      console.log('   Will use custom PostgreSQL migration instead...');
      skipPrismaMigrate = true;
    }
  }
  
  if (!skipPrismaMigrate) {
    try {
      // First, try to use Prisma's built-in migration system
      execSync('npx prisma migrate deploy --schema=prisma/schema.prisma', {
        stdio: 'inherit',
        cwd: path.join(__dirname, '..'),
      });
      console.log('✅ Prisma migrations completed successfully');
    } catch (migrateError) {
      console.log('⚠️  Prisma migrate deploy failed or no migrations found');
      console.error('   Error:', migrateError.message);
      console.log('   Attempting direct SQL migration...');
      skipPrismaMigrate = true;
    }
  }
  
  // Step 3: If Prisma migrate was skipped or failed, resolve migration state and sync schema
  if (skipPrismaMigrate) {
    // Attempt to mark all known migrations as applied to unblock P3009 state
    const migrationsDir = path.join(__dirname, '..', 'prisma', 'migrations');
    if (fs.existsSync(migrationsDir)) {
      const migrations = fs
        .readdirSync(migrationsDir)
        .filter((entry) => fs.statSync(path.join(migrationsDir, entry)).isDirectory());

      if (migrations.length) {
        console.log('\n🩹 Resolving migration history (marking as applied)...');
        migrations.forEach((migration) => {
          try {
            execSync(`npx prisma migrate resolve --applied ${migration} --schema=prisma/schema.prisma`, {
              stdio: 'inherit',
              cwd: path.join(__dirname, '..'),
            });
          } catch (resolveError) {
            console.warn(`⚠️  Failed to resolve migration ${migration}:`, resolveError.message);
          }
        });
      }
    }

    // Prefer custom SQL migration if provided
    const migrationPath = path.join(__dirname, '..', 'prisma', 'migrations-postgres', 'init.sql');
    let fallbackExecuted = false;
    
    if (fs.existsSync(migrationPath)) {
      console.log('\n📄 Step 3: Running custom SQL migration...');
      
      // Use .tmp directory for temporary files (should be in .gitignore)
      const tmpDir = path.join(__dirname, '..', '.tmp');
      if (!fs.existsSync(tmpDir)) {
        fs.mkdirSync(tmpDir, { recursive: true });
      }
      const tempSqlFile = path.join(tmpDir, `migration-${Date.now()}.sql`);
      
      try {
        const migrationSql = fs.readFileSync(migrationPath, 'utf8');
        
        // Write to temp file
        fs.writeFileSync(tempSqlFile, migrationSql);
        
        // Use Prisma db execute to run the SQL
        execSync(`npx prisma db execute --schema=prisma/schema.prisma --file=${tempSqlFile}`, {
          stdio: 'inherit',
          cwd: path.join(__dirname, '..'),
        });
        
        console.log('✅ Custom SQL migration completed successfully');
        fallbackExecuted = true;
      } catch (sqlError) {
        console.error('❌ Error running SQL migration:', sqlError.message);
        // fall through to db push fallback
      } finally {
        // Always clean up temp file
        if (fs.existsSync(tempSqlFile)) {
          fs.unlinkSync(tempSqlFile);
        }
      }
    }

    // Ultimate fallback: use prisma db push to synchronize schema directly
    if (!fallbackExecuted) {
      console.log('\n📄 Step 3: Running Prisma db push to synchronize schema...');
      try {
        execSync('npx prisma db push --schema=prisma/schema.prisma', {
          stdio: 'inherit',
          cwd: path.join(__dirname, '..'),
        });
        console.log('✅ Prisma db push completed successfully');
      } catch (dbPushError) {
        console.error('❌ Prisma db push failed:', dbPushError.message);
        throw dbPushError;
      }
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
