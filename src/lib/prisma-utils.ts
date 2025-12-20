/**
 * Prisma utility functions for SQLite
 */

/**
 * Creates a case-sensitive string filter for SQLite
 * (SQLite doesn't support case-insensitive mode)
 * 
 * @param value - The search string
 * @returns Prisma StringFilter
 */
export function caseInsensitiveStringFilter(value: string): { contains: string } {
  return { contains: value };
}

/**
 * Creates a case-sensitive string match for SQLite
 * (SQLite doesn't support case-insensitive mode)
 * 
 * @param value - The search string
 * @returns Prisma StringFilter with equals
 */
export function caseInsensitiveEquals(value: string): { equals: string } {
  return { equals: value };
}
