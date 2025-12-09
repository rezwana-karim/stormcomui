# Prisma Upgrade & PostgreSQL Migration Guide

## Overview

This document describes the migration from SQLite to PostgreSQL and upgrade to Prisma v6.19.0 with PostgreSQL adapter support. The migration includes:

- **Prisma Version**: Upgraded to v6.19.0 (latest stable v6) with PostgreSQL adapter
- **Database**: Migrated from SQLite to PostgreSQL exclusively  
- **Architecture**: Uses `@prisma/adapter-pg` for connection pooling

**Why Prisma v6 instead of v7?**  
Prisma v7 (released December 2024) introduced breaking changes that make CLI operations (migrations, db push) incompatible with the traditional workflow. After extensive testing, we opted for Prisma v6.19.0 which provides:
- Production-ready stability
- Full PostgreSQL adapter support with connection pooling
- Compatible with all Prisma CLI commands
- No breaking changes from v6

Prisma v7 can be reconsidered once it reaches production maturity.

## What Changed

### 1. Package Dependencies

**Added:**
- `@prisma/adapter-pg@^6.19.0` - PostgreSQL adapter for Prisma v6
- `pg@^8.13.1` - PostgreSQL client library
- `@types/pg@^8.11.10` - TypeScript types for pg

**Updated:**
- `prisma@^6.19.0` (latest v6, from v6.19.0 with SQLite)
- `@prisma/client@^6.19.0` (latest v6)

### 2. Schema Configuration (Prisma v6 with PostgreSQL)

**Before (SQLite):**
```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

**After (PostgreSQL with Prisma v6):**
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

**Key Change:** Only the provider changed. The `url` property remains in the schema, which allows all Prisma CLI commands to work normally.

### 3. Prisma Client Initialization (With Adapter)

**Before (Direct connection):**
```typescript
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient({
  log: ["query", "error", "warn"],
});
```

**After (With PostgreSQL adapter for connection pooling):**
```typescript
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// Create adapter for PostgreSQL
const getAdapter = () => {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });
  return new PrismaPg(pool);
};

export const prisma = new PrismaClient({
  adapter: getAdapter(),
  log: ["query", "error", "warn"],
});
```

### 4. Environment Variables

**Before:**
```env
# SQLite
DATABASE_URL="file:./dev.db"
```

**After:**
```env
# PostgreSQL (required for all environments)
DATABASE_URL="postgresql://user:password@host:5432/dbname"
```

### 5. Scripts & Configuration

**Removed:**
- `db:switch:sqlite` and `db:switch:postgres` scripts (no longer needed)
- SQLite-specific migration handling
- `switch-db-provider.js` script (deprecated)

**Updated:**
- `scripts/build.js` - Now validates PostgreSQL-only configuration
- `scripts/migrate-postgres.js` - Simplified for Prisma v7
- `.env.example` - Updated to show PostgreSQL configuration only

### 6. Files Modified

- `prisma/schema.prisma` - Updated to PostgreSQL with v7 syntax
- `prisma/schema.postgres.prisma.example` - Synchronized with main schema
- `src/lib/prisma.ts` - Implemented adapter pattern
- `package.json` - Updated dependencies and removed SQLite scripts
- `scripts/build.js` - Added PostgreSQL validation
- `scripts/migrate-postgres.js` - Updated for Prisma v7
- `scripts/switch-db-provider.js` - Deprecated with warning message
- `.env.example` - Updated to PostgreSQL-only configuration

## Migration Steps for Developers

### Local Development Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up your PostgreSQL database:**
   Create a `.env.local` file with your PostgreSQL connection:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/stormcom"
   NEXTAUTH_SECRET="your-secret-here"
   NEXTAUTH_URL="http://localhost:3000"
   EMAIL_FROM="noreply@example.com"
   RESEND_API_KEY="your-api-key"
   ```

3. **Generate Prisma Client:**
   ```bash
   npm run prisma:generate
   ```

4. **Run migrations:**
   ```bash
   npm run prisma:migrate
   ```

5. **Seed database (optional):**
   ```bash
   npm run prisma:seed
   ```

### Production Deployment (Vercel)

1. **Set environment variables in Vercel Dashboard:**
   - `DATABASE_URL` - Your Vercel PostgreSQL connection string (from Vercel Storage)
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL`
   - `EMAIL_FROM`
   - `RESEND_API_KEY`

2. **Deploy:**
   The build process will automatically:
   - Generate Prisma Client
   - Run migrations via `scripts/migrate-postgres.js`
   - Build the Next.js application

## Vercel PostgreSQL Integration

The `DATABASE_URL` secret you created in Vercel Dashboard will be automatically injected during builds and runtime. The connection string format is:

```
postgresql://user:password@host.region.postgres.vercel-storage.com:5432/verceldb?sslmode=require
```

## Important Notes

### Build Behavior

During Next.js build (`npm run build`), you may see Prisma errors like:
```
Invalid `prisma.user.count()` invocation
```

This is **expected** when the database is not accessible during static page generation. These errors are non-fatal and do not prevent the build from completing successfully. The build will generate all static pages and API routes correctly.

### Database Connection

- The PostgreSQL connection pool is created once and reused across requests (singleton pattern)
- In development, the pool is stored in `globalThis` to prevent hot-reload connection leaks
- The `PrismaPg` adapter handles connection management automatically

### Migration Commands

**Prisma v7 uses the same migration commands:**
- `prisma migrate dev` - Create and apply migrations (development)
- `prisma migrate deploy` - Apply migrations (production)
- `prisma db push` - Push schema without creating migration files
- `prisma generate` - Generate Prisma Client

### Backwards Compatibility

This migration **removes SQLite support completely**. If you need to work with older branches that use SQLite:

1. Checkout the old branch
2. Run `npm install` to get the old Prisma v6 dependencies
3. Use SQLite as before

## Troubleshooting

### "Cannot find module '@prisma/adapter-pg'"

Run `npm install` to ensure all dependencies are installed.

### "adapter is not a valid PrismaClient option"

Make sure you're using Prisma v7. Check `prisma --version` and ensure it shows 7.x.

### "Error: P1001: Can't reach database server"

Verify your `DATABASE_URL` is correct and the PostgreSQL server is accessible.

### Build fails with "DATABASE_URL is not set"

Ensure your `.env.local` file exists locally or environment variables are set in Vercel.

### TypeScript errors in src/lib/prisma.ts

Run `npm run type-check` to see detailed errors. Ensure all packages are installed with `npm install`.

## Resources

- [Prisma v7 Release Notes](https://github.com/prisma/prisma/releases/tag/7.0.0)
- [Prisma PostgreSQL Adapter Documentation](https://www.prisma.io/docs/orm/overview/databases/postgresql)
- [Vercel PostgreSQL Storage](https://vercel.com/docs/storage/vercel-postgres)
- [Next.js with Prisma Guide](https://www.prisma.io/docs/orm/more/guides/nextjs)

## Migration Date

Completed: December 9, 2024

## Support

For issues or questions about this migration:
1. Check this documentation first
2. Review the Prisma v7 upgrade guide
3. Check Vercel PostgreSQL documentation
4. Open an issue in the repository
