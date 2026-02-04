/**
 * Migration Script: Populate Store Subdomains
 * 
 * This script updates existing stores that have null subdomains,
 * setting subdomain = slug for multi-tenant routing support.
 * 
 * Run: node scripts/populate-subdomains.js
 * Or with tsx: npx tsx scripts/populate-subdomains.js
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Finding stores without subdomains...\n');

  // Find all stores where subdomain is null
  const storesWithoutSubdomain = await prisma.store.findMany({
    where: {
      subdomain: null,
      deletedAt: null,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      subdomain: true,
    },
  });

  if (storesWithoutSubdomain.length === 0) {
    console.log('✅ All stores already have subdomains configured.');
    return;
  }

  console.log(`Found ${storesWithoutSubdomain.length} store(s) without subdomain:\n`);

  for (const store of storesWithoutSubdomain) {
    console.log(`  - ${store.name} (slug: ${store.slug})`);
  }

  console.log('\n📝 Updating stores...\n');

  // Update each store to set subdomain = slug
  let updatedCount = 0;
  let errorCount = 0;

  for (const store of storesWithoutSubdomain) {
    try {
      // Ensure the subdomain is unique before updating
      const existingWithSubdomain = await prisma.store.findFirst({
        where: {
          subdomain: store.slug,
          id: { not: store.id },
        },
      });

      if (existingWithSubdomain) {
        console.log(`  ⚠️  Skipped "${store.name}": subdomain "${store.slug}" already in use by another store`);
        errorCount++;
        continue;
      }

      await prisma.store.update({
        where: { id: store.id },
        data: { subdomain: store.slug },
      });

      console.log(`  ✅ Updated "${store.name}": subdomain set to "${store.slug}"`);
      updatedCount++;
    } catch (error) {
      console.error(`  ❌ Failed to update "${store.name}":`, error.message);
      errorCount++;
    }
  }

  console.log('\n📊 Summary:');
  console.log(`  - Total stores processed: ${storesWithoutSubdomain.length}`);
  console.log(`  - Successfully updated: ${updatedCount}`);
  console.log(`  - Errors/Skipped: ${errorCount}`);

  if (updatedCount > 0) {
    console.log('\n🎉 Migration complete! Stores can now be accessed via subdomains.');
    console.log('   Example: https://{subdomain}.codestormhub.live');
  }
}

main()
  .catch((e) => {
    console.error('❌ Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
