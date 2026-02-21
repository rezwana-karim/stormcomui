/**
 * Canonical Storefront Configuration Validation
 *
 * Single source of truth for all Zod schemas governing StorefrontConfig.
 * Field names and structures align exactly with the TypeScript interfaces
 * in ./types.ts; constraints (max lengths, ranges, regex) originate from
 * the API route that was previously the most detailed validator.
 *
 * Consumers:
 *  - API routes (storefront, draft, publish, versions)
 *  - Editor toolbar import validation
 *  - schema.ts (re-exports for backward compat)
 */

import { z } from 'zod';
import { createId } from '@paralleldrive/cuid2';
import { HEX_COLOR_REGEX } from './defaults';

// ─── Constants ────────────────────────────────────────────────────────
export const MAX_CUSTOM_CSS_LENGTH = 10_000;
export const MAX_DRAFT_SIZE_BYTES = 512 * 1024; // 512 KB
export const MAX_IMPORT_SIZE_BYTES = 1024 * 1024; // 1 MB

// ─── Primitives ───────────────────────────────────────────────────────
export const hexColorSchema = z
  .string()
  .regex(HEX_COLOR_REGEX, 'Invalid hex color format');

const fontFamilySchema = z.enum([
  'inter',
  'roboto',
  'poppins',
  'playfair',
  'montserrat',
  'geist',
  'cormorant',
]);

const trustBadgeIconSchema = z.enum([
  'truck',
  'shield',
  'star',
  'clock',
  'heart',
  'check',
  'refresh',
  'award',
]);

const sectionIdSchema = z.enum([
  'hero',
  'trustBadges',
  'categories',
  'featuredProducts',
  'newArrivals',
  'bestSellers',
  'testimonials',
  'brands',
  'newsletter',
  'discountBanners',
  'content',
]);

// ─── CTA Button ───────────────────────────────────────────────────────
const ctaButtonSchema = z.object({
  text: z.string().min(1).max(100),
  link: z.string().min(1).max(500),
  variant: z.enum(['primary', 'secondary', 'outline']),
});

// ─── Theme ────────────────────────────────────────────────────────────
const themeColorsSchema = z.object({
  primary: hexColorSchema,
  secondary: hexColorSchema,
  accent: hexColorSchema,
  background: hexColorSchema,
  foreground: hexColorSchema,
  muted: hexColorSchema,
});

const typographySchema = z.object({
  fontFamily: fontFamilySchema,
  headingFontFamily: fontFamilySchema.optional(),
  baseFontSize: z.number().min(12).max(20),
  headingScale: z.number().min(1).max(2),
});

const themeSettingsSchema = z.object({
  templateId: z.enum([
    'modern',
    'classic',
    'bold',
    'elegant',
    'minimal',
    'boutique',
    'food',
    'fashion',
    'electronics',
    'wellness',
    'furniture',
    'sports',
    'beauty',
    'bookshop',
    'ecommerce',
    // v2 category-led themes
    'electronics-neo',
    'fashion-editorial',
    'beauty-luxe',
    'food-fresh',
    'furniture-scandi',
    'wellness-calm',
    // v3 unique industry themes (2026-02)
    'sustainable-earth',
    'luxury-noir',
    'kids-playful',
    'pets-friendly',
    'automotive-bold',
    'artisan-craft',
    // v3 imported themes (derived from external repos)
    'dapper-divine',
    'aura-style',
  ]),
  colors: themeColorsSchema,
  colorsDark: themeColorsSchema.optional(),
  typography: typographySchema,
  layout: z.enum(['full-width', 'boxed', 'centered']),
  borderRadius: z.enum(['none', 'sm', 'md', 'lg', 'xl']),
  customCSS: z.string().max(MAX_CUSTOM_CSS_LENGTH).optional(),
});

// ─── Hero ─────────────────────────────────────────────────────────────
const heroSectionSchema = z.object({
  enabled: z.boolean(),
  style: z.enum(['gradient', 'image', 'minimal', 'split', 'video']),
  layout: z.enum(['default', 'split-left', 'split-right']).optional(),
  title: z.string().max(200),
  subtitle: z.string().max(500).optional(),
  backgroundImage: z.string().url().optional(),
  backgroundGradient: z.string().max(200).optional(),
  overlayOpacity: z.number().min(0).max(100),
  primaryCTA: ctaButtonSchema.optional(),
  secondaryCTA: ctaButtonSchema.optional(),
  alignment: z.enum(['left', 'center', 'right']),
  minHeight: z.enum(['sm', 'md', 'lg', 'xl']),
  videoUrl: z.string().url().optional(),
  enableParallax: z.boolean().optional(),
  enableTypingEffect: z.boolean().optional(),
  typingTexts: z.array(z.string().max(200)).max(5).optional(),
  splitImage: z.string().url().optional(),
});

// ─── Featured Products ────────────────────────────────────────────────
const featuredProductsSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(100),
  subtitle: z.string().max(200).optional(),
  showViewAll: z.boolean(),
  productsCount: z.number().min(4).max(24),
  cardStyle: z.enum(['standard', 'overlay', 'minimal', 'detailed']),
  columns: z.object({
    mobile: z.number().min(1).max(2),
    tablet: z.number().min(2).max(4),
    desktop: z.number().min(3).max(6),
  }),
});

// ─── Currency ─────────────────────────────────────────────────────────
const currencyConfigSchema = z.object({
  code: z.string().min(1).max(10),
  symbol: z.string().min(1).max(5),
  symbolPosition: z.enum(['before', 'after']),
  decimalSeparator: z.string().max(1),
  thousandsSeparator: z.string().max(1),
  decimalPlaces: z.number().min(0).max(4),
});

// ─── New Arrivals ─────────────────────────────────────────────────────
const newArrivalsSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(100),
  subtitle: z.string().max(200).optional(),
  showViewAll: z.boolean(),
  productsCount: z.number().min(4).max(24),
  columns: z.object({
    mobile: z.number().min(1).max(2),
    tablet: z.number().min(2).max(4),
    desktop: z.number().min(3).max(6),
  }),
});

// ─── Best Sellers ─────────────────────────────────────────────────────
const bestSellersSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(100),
  subtitle: z.string().max(200).optional(),
  showViewAll: z.boolean(),
  productsCount: z.number().min(4).max(24),
  columns: z.object({
    mobile: z.number().min(1).max(2),
    tablet: z.number().min(2).max(4),
    desktop: z.number().min(3).max(6),
  }),
});

// ─── Categories ───────────────────────────────────────────────────────
const categoriesSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(100),
  subtitle: z.string().max(200).optional(),
  showViewAll: z.boolean(),
  maxCategories: z.number().min(4).max(12),
  displayStyle: z.enum(['grid', 'carousel']),
});

// ─── Discount Banners ─────────────────────────────────────────────────
const discountBannerSchema = z.object({
  id: z.string(),
  enabled: z.boolean(),
  text: z.string().max(200),
  link: z.string().max(500).optional(),
  backgroundColor: hexColorSchema,
  textColor: hexColorSchema,
  position: z.enum(['top', 'bottom']),
  dismissible: z.boolean(),
  expiresAt: z.string().optional(),
});

// ─── Trust Badges ─────────────────────────────────────────────────────
const trustBadgeSchema = z.object({
  id: z.string(),
  enabled: z.boolean(),
  icon: trustBadgeIconSchema,
  title: z.string().max(100),
  description: z.string().max(200),
});

const trustBadgesSectionSchema = z.object({
  enabled: z.boolean(),
  badges: z.array(trustBadgeSchema).max(6),
});

// ─── Footer ───────────────────────────────────────────────────────────
const footerLinkSchema = z.object({
  id: z.string(),
  text: z.string().max(50),
  url: z.string().max(500),
});

const footerLinkGroupSchema = z.object({
  id: z.string(),
  title: z.string().max(50),
  links: z.array(footerLinkSchema).max(10),
});

const footerConfigSchema = z.object({
  showDescription: z.boolean(),
  showContact: z.boolean(),
  showSocialLinks: z.boolean(),
  socialLinks: z
    .object({
      facebook: z.string().url().optional(),
      twitter: z.string().url().optional(),
      instagram: z.string().url().optional(),
      youtube: z.string().url().optional(),
      linkedin: z.string().url().optional(),
    })
    .optional(),
  customLinkGroups: z.array(footerLinkGroupSchema).max(4),
  copyrightText: z.string().max(200).optional(),
  showPoweredBy: z.boolean(),
});

// ─── Newsletter ───────────────────────────────────────────────────────
const newsletterSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(100),
  subtitle: z.string().max(200).optional(),
  placeholder: z.string().max(50),
  buttonText: z.string().max(30),
  successMessage: z.string().max(100),
  backgroundColor: z.string().optional(),
  showIcon: z.boolean().optional(),
});

// ─── Testimonials ─────────────────────────────────────────────────────
const testimonialSchema = z.object({
  id: z.string(),
  name: z.string().max(100),
  role: z.string().max(100).optional(),
  company: z.string().max(100).optional(),
  avatar: z.string().url().optional(),
  content: z.string().max(500),
  rating: z.number().min(1).max(5),
});

const testimonialsSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(100),
  subtitle: z.string().max(200).optional(),
  testimonials: z.array(testimonialSchema).max(10),
  displayStyle: z.enum(['carousel', 'grid']),
  autoplay: z.boolean().optional(),
});

// ─── Brands ───────────────────────────────────────────────────────────
const brandLogoSchema = z.object({
  id: z.string(),
  name: z.string().max(100),
  logoUrl: z.string().url(),
  websiteUrl: z.string().url().optional(),
});

const brandsSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(100).optional(),
  subtitle: z.string().max(200).optional(),
  brands: z.array(brandLogoSchema).max(20),
  grayscale: z.boolean().optional(),
  autoplay: z.boolean().optional(),
});

// ─── Content Blocks ───────────────────────────────────────────────────
const textBlockSchema = z.object({
  id: z.string(),
  type: z.literal('text'),
  enabled: z.boolean(),
  order: z.number(),
  content: z.string().max(10_000),
  alignment: z.enum(['left', 'center', 'right']),
  fontSize: z.enum(['sm', 'base', 'lg', 'xl']),
});

const imageBlockSchema = z.object({
  id: z.string(),
  type: z.literal('image'),
  enabled: z.boolean(),
  order: z.number(),
  imageUrl: z.string().max(2000),
  altText: z.string().max(200),
  caption: z.string().max(200).optional(),
  link: z.string().max(500).optional(),
  aspectRatio: z.enum(['16:9', '4:3', '1:1', 'auto']),
});

const imageWithTextBlockSchema = z.object({
  id: z.string(),
  type: z.literal('image-with-text'),
  enabled: z.boolean(),
  order: z.number(),
  imageUrl: z.string().max(2000),
  altText: z.string().max(200),
  imagePosition: z.enum(['left', 'right']),
  title: z.string().max(200),
  content: z.string().max(2000),
  ctaText: z.string().max(50).optional(),
  ctaLink: z.string().max(500).optional(),
});

const videoBlockSchema = z.object({
  id: z.string(),
  type: z.literal('video'),
  enabled: z.boolean(),
  order: z.number(),
  videoUrl: z.string().max(500),
  title: z.string().max(200).optional(),
  aspectRatio: z.enum(['16:9', '4:3', '1:1']),
  autoplay: z.boolean().optional(),
});

const ctaButtonBlockSchema = z.object({
  id: z.string(),
  type: z.literal('cta-button'),
  enabled: z.boolean(),
  order: z.number(),
  text: z.string().max(100),
  link: z.string().max(500),
  variant: z.enum(['primary', 'secondary', 'outline']),
  alignment: z.enum(['left', 'center', 'right']),
  size: z.enum(['sm', 'md', 'lg']),
});

const spacerBlockSchema = z.object({
  id: z.string(),
  type: z.literal('spacer'),
  enabled: z.boolean(),
  order: z.number(),
  height: z.number().min(0).max(500),
});

const dividerBlockSchema = z.object({
  id: z.string(),
  type: z.literal('divider'),
  enabled: z.boolean(),
  order: z.number(),
  style: z.enum(['solid', 'dashed', 'dotted']),
  thickness: z.number().min(1).max(10),
  color: hexColorSchema.optional(),
});

const featureGridBlockSchema = z.object({
  id: z.string(),
  type: z.literal('feature-grid'),
  enabled: z.boolean(),
  order: z.number(),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  features: z
    .array(
      z.object({
        id: z.string(),
        icon: trustBadgeIconSchema,
        title: z.string().max(100),
        description: z.string().max(200),
      }),
    )
    .max(12),
});

const iconListBlockSchema = z.object({
  id: z.string(),
  type: z.literal('icon-list'),
  enabled: z.boolean(),
  order: z.number(),
  items: z
    .array(
      z.object({
        id: z.string(),
        icon: trustBadgeIconSchema,
        text: z.string().max(200),
      }),
    )
    .max(20),
});

const blockSchema = z.discriminatedUnion('type', [
  textBlockSchema,
  imageBlockSchema,
  imageWithTextBlockSchema,
  videoBlockSchema,
  ctaButtonBlockSchema,
  spacerBlockSchema,
  dividerBlockSchema,
  featureGridBlockSchema,
  iconListBlockSchema,
]);

// ─── Content Section ──────────────────────────────────────────────────
const contentSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(200).optional(),
  subtitle: z.string().max(500).optional(),
  blocks: z.array(blockSchema).max(50),
  backgroundColor: hexColorSchema.optional(),
  padding: z.enum(['none', 'sm', 'md', 'lg']).optional(),
  maxWidth: z.enum(['full', 'xl', '2xl', '4xl', '6xl']).optional(),
});

// ─── Color Scheme ─────────────────────────────────────────────────────
export const colorSchemeSchema = z.object({
  id: z.string().max(50),
  name: z.string().max(50),
  colors: themeColorsSchema,
});

// ═══════════════════════════════════════════════════════════════════════
// Full StorefrontConfig Schema
// ═══════════════════════════════════════════════════════════════════════

/**
 * Complete StorefrontConfig schema used for API validation (PUT / publish).
 * Every field that is required in types.ts is required here; optional
 * fields in types.ts are .optional() here.
 */
export const storefrontConfigSchema = z.object({
  version: z.number(),
  sectionOrder: z.array(sectionIdSchema).max(20),
  currency: currencyConfigSchema.optional(),
  theme: themeSettingsSchema,
  hero: heroSectionSchema,
  featuredProducts: featuredProductsSchema,
  newArrivals: newArrivalsSectionSchema.optional(),
  bestSellers: bestSellersSectionSchema.optional(),
  categories: categoriesSectionSchema,
  discountBanners: z.array(discountBannerSchema).max(5),
  trustBadges: trustBadgesSectionSchema,
  footer: footerConfigSchema,
  newsletter: newsletterSectionSchema.optional(),
  testimonials: testimonialsSectionSchema.optional(),
  brands: brandsSectionSchema.optional(),
  content: contentSectionSchema.optional(),
});

/**
 * Partial (deep partial) schema for PATCH / incremental updates.
 * All top-level keys are optional so callers can send a subset.
 */
export const storefrontConfigPartialSchema = z.object({
  version: z.number().optional(),
  sectionOrder: z.array(sectionIdSchema).max(20).optional(),
  currency: currencyConfigSchema.optional(),
  theme: themeSettingsSchema.optional(),
  hero: heroSectionSchema.optional(),
  featuredProducts: featuredProductsSchema.optional(),
  newArrivals: newArrivalsSectionSchema.optional(),
  bestSellers: bestSellersSectionSchema.optional(),
  categories: categoriesSectionSchema.optional(),
  discountBanners: z.array(discountBannerSchema).max(5).optional(),
  trustBadges: trustBadgesSectionSchema.optional(),
  footer: footerConfigSchema.optional(),
  newsletter: newsletterSectionSchema.optional(),
  testimonials: testimonialsSectionSchema.optional(),
  brands: brandsSectionSchema.optional(),
  content: contentSectionSchema.optional(),
});

/**
 * Lenient schema for import validation.
 * Uses passthrough() to keep unknown keys so that configs from newer
 * versions with extra fields don't fail, while still validating what
 * we know about.
 */
export const storefrontConfigImportSchema = storefrontConfigSchema.passthrough();

// ═══════════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════════

/**
 * Re-generate every `id` field in a StorefrontConfig to avoid collisions
 * when importing configs from external sources.
 */
export function normalizeConfigIds(
  config: z.infer<typeof storefrontConfigSchema>,
): z.infer<typeof storefrontConfigSchema> {
  const replaceId = <T extends { id: string }>(item: T): T => ({
    ...item,
    id: createId(),
  });

  return {
    ...config,
    discountBanners: config.discountBanners.map(replaceId),
    trustBadges: {
      ...config.trustBadges,
      badges: config.trustBadges.badges.map(replaceId),
    },
    footer: {
      ...config.footer,
      customLinkGroups: (config.footer.customLinkGroups ?? []).map((g) => ({
        ...replaceId(g),
        links: g.links.map(replaceId),
      })),
    },
    ...(config.testimonials && {
      testimonials: {
        ...config.testimonials,
        testimonials: config.testimonials.testimonials.map(replaceId),
      },
    }),
    ...(config.brands && {
      brands: {
        ...config.brands,
        brands: config.brands.brands.map(replaceId),
      },
    }),
    ...(config.content && {
      content: {
        ...config.content,
        blocks: config.content.blocks.map((block) => {
          const newBlock = replaceId(block);
          if ('features' in newBlock && Array.isArray(newBlock.features)) {
            return {
              ...newBlock,
              features: newBlock.features.map(replaceId),
            };
          }
          if ('items' in newBlock && Array.isArray(newBlock.items)) {
            return {
              ...newBlock,
              items: newBlock.items.map(replaceId),
            };
          }
          return newBlock;
        }),
      },
    }),
  };
}

/**
 * Format Zod validation errors into user-friendly strings.
 */
export function formatValidationErrors(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.join('.');
    return path ? `${path}: ${issue.message}` : issue.message;
  });
}

// ─── Exported sub-schemas (for targeted validation) ───────────────────
export {
  themeSettingsSchema,
  heroSectionSchema,
  featuredProductsSchema,
  newArrivalsSectionSchema,
  bestSellersSectionSchema,
  currencyConfigSchema,
  categoriesSectionSchema,
  discountBannerSchema,
  trustBadgesSectionSchema,
  footerConfigSchema,
  newsletterSectionSchema,
  testimonialsSectionSchema,
  brandsSectionSchema,
  contentSectionSchema,
  blockSchema,
  sectionIdSchema,
};
