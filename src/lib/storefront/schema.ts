/**
 * Storefront Configuration Schema
 *
 * Re-exports from the canonical validation module for backward compatibility.
 * The single source of truth lives in ./validation.ts.
 */

export {
  storefrontConfigSchema,
  storefrontConfigPartialSchema,
  storefrontConfigImportSchema,
  themeSettingsSchema,
  heroSectionSchema,
  featuredProductsSchema as featuredProductsSectionSchema,
  categoriesSectionSchema,
  discountBannerSchema,
  trustBadgesSectionSchema,
  footerConfigSchema as footerSectionSchema,
  newsletterSectionSchema,
  testimonialsSectionSchema,
  brandsSectionSchema,
  contentSectionSchema,
  blockSchema,
  sectionIdSchema,
  colorSchemeSchema,
  hexColorSchema,
  normalizeConfigIds,
  formatValidationErrors,
  MAX_CUSTOM_CSS_LENGTH,
  MAX_DRAFT_SIZE_BYTES,
  MAX_IMPORT_SIZE_BYTES,
} from './validation';

export type { z } from 'zod';
import type { z } from 'zod';
import type { storefrontConfigSchema } from './validation';
export type StorefrontConfigSchema = z.infer<typeof storefrontConfigSchema>;
