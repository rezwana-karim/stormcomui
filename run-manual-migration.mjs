import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function runManualMigration() {
  try {
    console.log("🔧 Running manual migration step by step...\n");
    
    // Step 1: Add temporary column
    console.log("Step 1: Adding temporary TEXT column...");
    try {
      await prisma.$executeRawUnsafe(`ALTER TABLE "Store" ADD COLUMN "subscriptionPlan_temp" TEXT`);
      console.log("✅ Temporary column added");
    } catch (error) {
      console.log("⚠️  Error (column may already exist):", error.message);
    }
    
    // Step 2: Copy data
    console.log("\nStep 2: Copying data from enum to text...");
    const result = await prisma.$executeRawUnsafe(
      `UPDATE "Store" SET "subscriptionPlan_temp" = "subscriptionPlan"::text`
    );
    console.log(`✅ Updated ${result} rows`);
    
    // Step 3: Drop old column
    console.log("\nStep 3: Dropping old enum column...");
    await prisma.$executeRawUnsafe(`ALTER TABLE "Store" DROP COLUMN "subscriptionPlan"`);
    console.log("✅ Old column dropped");
    
    // Step 4: Rename
    console.log("\nStep 4: Renaming temp column...");
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Store" RENAME COLUMN "subscriptionPlan_temp" TO "subscriptionPlan"`
    );
    console.log("✅ Column renamed");
    
    // Step 5: Set NOT NULL
    console.log("\nStep 5: Setting NOT NULL constraint...");
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Store" ALTER COLUMN "subscriptionPlan" SET NOT NULL`
    );
    console.log("✅ NOT NULL constraint added");
    
    // Step 6: Set default
    console.log("\nStep 6: Setting default value...");
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Store" ALTER COLUMN "subscriptionPlan" SET DEFAULT 'FREE'`
    );
    console.log("✅ Default value set");
    
    // Step 7: Fix subscriptionStatus
    console.log("\nStep 7: Making subscriptionStatus nullable...");
    try {
      await prisma.$executeRawUnsafe(
        `ALTER TABLE "Store" ALTER COLUMN "subscriptionStatus" DROP NOT NULL`
      );
      console.log("✅ subscriptionStatus is now nullable");
    } catch (error) {
      console.log("⚠️  Error:", error.message);
    }
    
    // Verify
    console.log("\n📊 Verifying migration...");
    const verification = await prisma.$queryRaw`
      SELECT column_name, data_type, column_default, is_nullable, udt_name
      FROM information_schema.columns 
      WHERE table_name = 'Store' 
      AND column_name IN ('subscriptionPlan', 'subscriptionStatus')
      ORDER BY column_name;
    `;
    console.log(JSON.stringify(verification, null, 2));
    
    console.log("\n✅ Manual migration completed!");
    
  } catch (error) {
    console.error("❌ Migration failed:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

runManualMigration();
