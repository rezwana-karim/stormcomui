/**
 * Shared Validation Utilities
 * Common validation schemas and helpers used across services
 * Reduces code duplication in validation logic
 */

import { z } from 'zod';

// ============================================================================
// COMMON VALIDATION SCHEMAS
// ============================================================================

/**
 * Slug validation schema - used across products, categories, brands
 */
export const slugSchema = z
  .string()
  .min(1, 'Slug is required')
  .max(255)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format. Use lowercase letters, numbers, and hyphens only');

/**
 * Optional slug schema - auto-generated if not provided
 */
export const optionalSlugSchema = slugSchema.optional();

/**
 * Name validation schema - common for entities
 */
export const nameSchema = z
  .string()
  .min(1, 'Name is required')
  .max(255, 'Name must be less than 255 characters')
  .trim();

/**
 * Description validation schema
 */
export const descriptionSchema = z
  .string()
  .max(5000, 'Description must be less than 5000 characters')
  .optional();

/**
 * Short description validation schema
 */
export const shortDescriptionSchema = z
  .string()
  .max(500, 'Short description must be less than 500 characters')
  .optional();

/**
 * Price validation schema - must be non-negative
 */
export const priceSchema = z
  .number()
  .min(0, 'Price must be non-negative')
  .finite('Price must be a valid number');

/**
 * Optional price schema
 */
export const optionalPriceSchema = priceSchema.optional().nullable();

/**
 * Quantity validation schema - must be non-negative integer
 */
export const quantitySchema = z
  .number()
  .int('Quantity must be an integer')
  .min(0, 'Quantity must be non-negative');

/**
 * SKU validation schema
 */
export const skuSchema = z
  .string()
  .min(1, 'SKU is required')
  .max(100, 'SKU must be less than 100 characters')
  .trim();

/**
 * Optional SKU schema
 */
export const optionalSkuSchema = skuSchema.optional().nullable();

/**
 * Image URL validation schema
 */
export const imageUrlSchema = z
  .string()
  .min(1, 'Image URL is required')
  .refine(
    (v) => {
      if (!v) return true;
      try {
        // Accept absolute URLs
        new URL(v);
        return true;
      } catch {
        // Accept relative paths starting with '/'
        return typeof v === 'string' && v.startsWith('/');
      }
    },
    { message: 'Invalid image URL format' }
  )
  .optional()
  .nullable();

/**
 * Email validation schema
 */
export const emailSchema = z
  .string()
  .email('Invalid email address')
  .max(255, 'Email must be less than 255 characters')
  .trim()
  .toLowerCase();

/**
 * Phone number validation schema (flexible format)
 */
export const phoneSchema = z
  .string()
  .min(10, 'Phone number must be at least 10 characters')
  .max(20, 'Phone number must be less than 20 characters')
  .trim();

/**
 * URL validation schema
 */
export const urlSchema = z
  .string()
  .url('Invalid URL format')
  .max(2000, 'URL must be less than 2000 characters')
  .optional()
  .nullable();

/**
 * CUID validation schema
 */
export const cuidSchema = z
  .string()
  .cuid('Invalid ID format');

/**
 * Optional CUID schema
 */
export const optionalCuidSchema = cuidSchema.optional().nullable();

/**
 * Boolean checkbox schema - handles string 'true'/'false' from forms
 */
export const checkboxSchema = z
  .union([z.boolean(), z.string()])
  .transform((val) => val === true || val === 'true');

/**
 * Sort order validation schema
 */
export const sortOrderSchema = z
  .enum(['asc', 'desc'])
  .default('desc');

/**
 * Pagination schema
 */
export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  perPage: z.number().int().min(1).max(100).default(10),
});

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validate and sanitize slug
 * Generates slug from name if not provided
 */
export function validateSlug(slug: string | undefined, name: string): string {
  if (slug) {
    return slugSchema.parse(slug);
  }
  
  // Generate slug from name
  return generateSlug(name);
}

/**
 * Generate slug from string
 */
export function generateSlug(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Validate and parse price
 * Ensures price is a valid non-negative number
 */
export function validatePrice(price: number | string): number {
  const numPrice = typeof price === 'string' ? parseFloat(price) : price;
  return priceSchema.parse(numPrice);
}

/**
 * Validate and parse quantity
 */
export function validateQuantity(quantity: number | string): number {
  const numQuantity = typeof quantity === 'string' ? parseInt(quantity, 10) : quantity;
  return quantitySchema.parse(numQuantity);
}

/**
 * Validate email and normalize
 */
export function validateEmail(email: string): string {
  return emailSchema.parse(email);
}

/**
 * Parse and validate pagination params
 */
export function validatePagination(page?: number, perPage?: number) {
  return paginationSchema.parse({ page, perPage });
}

/**
 * Validate required fields exist
 */
export function validateRequired<T extends Record<string, unknown>>(
  data: T,
  requiredFields: (keyof T)[],
  entityName: string = 'Entity'
): void {
  const missing = requiredFields.filter((field) => {
    const value = data[field];
    return value === undefined || value === null || value === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `${entityName} validation failed: Missing required fields: ${missing.join(', ')}`
    );
  }
}

/**
 * Safe JSON parse with Zod schema validation
 */
export function parseAndValidateJson<T>(
  jsonString: string | null | undefined,
  schema: z.ZodSchema<T>,
  fallback: T
): T {
  if (!jsonString) return fallback;

  try {
    const parsed = JSON.parse(jsonString);
    return schema.parse(parsed);
  } catch (error) {
    // Use logger for consistency - import at top of file if logger is available
    // For now, keep console.warn to avoid circular dependencies
    console.warn('Failed to parse and validate JSON:', error);
    return fallback;
  }
}

// ============================================================================
// COMMON FILTER SCHEMAS
// ============================================================================

/**
 * Base filter schema that can be extended
 */
export const baseFilterSchema = z.object({
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: sortOrderSchema,
  page: z.number().int().min(1).default(1),
  perPage: z.number().int().min(1).max(100).default(10),
});

export type BaseFilters = z.infer<typeof baseFilterSchema>;

/**
 * Date range filter schema
 */
export const dateRangeSchema = z.object({
  dateFrom: z.date().optional(),
  dateTo: z.date().optional(),
});

/**
 * Published status filter schema
 */
export const publishedFilterSchema = z.object({
  isPublished: z.boolean().optional(),
});

