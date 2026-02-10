/**
 * Shared Validation Schemas (compatibility layer)
 * 
 * This module provides validation schemas by delegating to the
 * canonical implementation in `src/lib/validation-utils.ts`.
 * 
 * The `validation-utils` module already provides comprehensive
 * validation schemas with consistent rules used across services.
 * 
 * This file exists as a thin wrapper to:
 * - Preserve backwards-compatible imports from `@/lib/validations/common`
 * - Provide aliases for common validation patterns
 * while keeping a single source of truth for validation logic.
 */

import { z } from 'zod';
import {
  emailSchema as baseEmailSchema,
  phoneSchema as basePhoneSchema,
  slugSchema as baseSlugSchema,
  nameSchema as baseNameSchema,
  priceSchema as basePriceSchema,
  descriptionSchema,
  shortDescriptionSchema,
  quantitySchema,
  skuSchema,
  urlSchema,
  imageUrlSchema,
  sortOrderSchema,
  paginationSchema,
  cuidSchema,
} from '@/lib/validation-utils';

/**
 * Email validation - delegates to validation-utils
 */
export const emailSchema = baseEmailSchema;

/**
 * Password validation
 * Note: This is a specific pattern not in validation-utils
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[a-zA-Z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one special character');

/**
 * Slug validation - delegates to validation-utils
 */
export const slugSchema = baseSlugSchema;

/**
 * Name validation - delegates to validation-utils
 */
export const nameSchema = baseNameSchema;

/**
 * Price validation - delegates to validation-utils
 */
export const priceSchema = basePriceSchema;

/**
 * Phone number validation - delegates to validation-utils
 */
export const phoneSchema = basePhoneSchema;

/**
 * Re-export other common schemas from validation-utils
 */
export {
  descriptionSchema,
  shortDescriptionSchema,
  quantitySchema,
  skuSchema,
  urlSchema,
  imageUrlSchema,
  sortOrderSchema,
  paginationSchema,
  cuidSchema,
};

