/**
 * Prisma utility functions for PostgreSQL
 */

/**
 * Creates a case-insensitive string filter for PostgreSQL
 * 
 * @param value - The search string
 * @returns Prisma StringFilter with case-insensitive mode
 */
export function caseInsensitiveStringFilter(value: string): { contains: string; mode: 'insensitive' } {
  return { contains: value, mode: 'insensitive' };
}

/**
 * Creates a case-insensitive string match for PostgreSQL
 * 
 * @param value - The search string
 * @returns Prisma StringFilter with case-insensitive equals
 */
export function caseInsensitiveEquals(value: string): { equals: string; mode: 'insensitive' } {
  return { equals: value, mode: 'insensitive' };
}

