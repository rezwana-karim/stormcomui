import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as { 
  prisma: PrismaClient | undefined;
  adapter: PrismaPg | undefined;
};

// Create adapter for PostgreSQL
const getAdapter = () => {
  if (!globalForPrisma.adapter) {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
    globalForPrisma.adapter = new PrismaPg(pool);
  }
  return globalForPrisma.adapter;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: getAdapter(),
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
