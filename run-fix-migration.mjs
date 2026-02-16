import { PrismaClient } from "@prisma/client";
import { readFileSync } from "fs";

const prisma = new PrismaClient();

async function runMigration() {
  try {
    console.log("🔧 Running force fix subscription column migration...");
    
    const sql = readFileSync("force-fix-subscription.sql", "utf-8");
    
    // Split the SQL by semicolons and execute each statement
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      console.log(`[${i + 1}/${statements.length}] Executing: ${statement.substring(0, 80)}...`);
      await prisma.$executeRawUnsafe(statement);
      console.log(`  ✓ Success`);
    }
    
    console.log("\n✅ Migration completed successfully!");
    
    // Verify the changes
    const result = await prisma.$queryRaw`
      SELECT column_name, data_type, column_default, udt_name
      FROM information_schema.columns 
      WHERE table_name = 'Store' 
      AND column_name IN ('subscriptionPlan', 'subscription Status')
      ORDER BY column_name;
    `;
    
    console.log("\n📊 Verified column types:");
    console.log(JSON.stringify(result, null, 2));
    
  } catch (error) {
    console.error("❌ Migration error:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

runMigration();
