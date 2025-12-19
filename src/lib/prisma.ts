import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { 
  prisma: PrismaClient | undefined;
};

// Determine if using PostgreSQL (has postgres:// or postgresql:// in URL)
const isPostgres = process.env.DATABASE_URL?.startsWith('postgres');

// Create Prisma adapter only for PostgreSQL
const adapter = isPostgres ? new PrismaPg({ 
  connectionString: process.env.DATABASE_URL,
}) : undefined;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(adapter ? { adapter } : {}), // Only add adapter if using PostgreSQL
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
