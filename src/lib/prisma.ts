import { PrismaClient, Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { 
  prisma: PrismaClient | undefined;
  queryMetrics: QueryMetrics | undefined;
  listenersAttached: boolean | undefined;
};

// Query metrics for monitoring
interface QueryMetrics {
  total: number;
  slow: number;
  errors: number;
  lastSlowQuery?: { query: string; duration: number; timestamp: Date };
}

// Create Prisma adapter factory with pool config
const adapter = new PrismaPg({ 
  connectionString: process.env.DATABASE_URL,
});

// Configure logging based on environment
const logConfig: Prisma.LogDefinition[] = process.env.NODE_ENV === "development" 
  ? [
      { level: "query", emit: "event" },
      { level: "error", emit: "stdout" },
      { level: "warn", emit: "stdout" },
    ]
  : [{ level: "error", emit: "stdout" }];

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: logConfig,
  });

// Initialize query metrics
const queryMetrics: QueryMetrics = globalForPrisma.queryMetrics ?? {
  total: 0,
  slow: 0,
  errors: 0,
};

// Track slow queries in development (>100ms threshold)
const SLOW_QUERY_THRESHOLD_MS = 100;

if (process.env.NODE_ENV === "development" && !globalForPrisma.listenersAttached) {
  globalForPrisma.listenersAttached = true;
  
  // @ts-expect-error - Prisma types for $on are not well-defined for 'query' events
  prisma.$on("query", (e: { query: string; duration: number }) => {
    queryMetrics.total++;
    
    if (e.duration > SLOW_QUERY_THRESHOLD_MS) {
      queryMetrics.slow++;
      queryMetrics.lastSlowQuery = {
        query: e.query.slice(0, 200),
        duration: e.duration,
        timestamp: new Date(),
      };
      
      // Log slow queries with warning
      console.warn(
        `🐌 Slow query (${e.duration}ms):`,
        e.query.slice(0, 100) + (e.query.length > 100 ? "..." : "")
      );
    }
  });
}

/**
 * Get current query metrics for monitoring
 * Useful for debugging and performance monitoring
 */
export function getQueryMetrics(): QueryMetrics {
  return { ...queryMetrics };
}

/**
 * Reset query metrics (useful for testing)
 */
export function resetQueryMetrics(): void {
  queryMetrics.total = 0;
  queryMetrics.slow = 0;
  queryMetrics.errors = 0;
  queryMetrics.lastSlowQuery = undefined;
}

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.queryMetrics = queryMetrics;
}

export default prisma;

