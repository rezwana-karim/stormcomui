/**
 * Storefront Configuration Schema
 * 
 * Zod validation schemas for storefront configuration.
 * Used for runtime validation of imported themes and API payloads.
 */

import { z } from 'zod';

// Theme template identifiers
export const themeTemplateIdSchema = z.enum([
  'modern',
  'classic',
  'bold',
  'elegant',
  'minimal',
  'boutique',
]);

// Layout variants
export const layoutVariantSchema = z.enum(['full-width', 'boxed', 'centered']);

// Hero styles
export const heroStyleSchema = z.enum([
  'gradient',
  'image',
  'minimal',
  'split',
  'video',
]);

// Hero layout variants
export const heroLayoutSchema = z.enum(['default', 'split-left', 'split-right']);

// Product card styles
export const productCardStyleSchema = z.enum([
  'standard',
  'overlay',
  'minimal',
  'detailed',
]);

// Font family options
export const fontFamilySchema = z.enum([
  'inter',
  'roboto',
  'poppins',
  'playfair',
  'montserrat',
  'geist',
]);

// Trust badge icon types
export const trustBadgeIconSchema = z.enum([
  'truck',
  'shield',
  'star',
  'clock',
  'heart',
  'check',
  'refresh',
  'award',
]);

// Theme colors
export const themeColorsSchema = z.object({
  primary: z.string(),
  secondary: z.string(),
  accent: z.string(),
  background: z.string(),
  foreground: z.string(),
  muted: z.string(),
});

// Typography settings
export const typographySettingsSchema = z.object({
  fontFamily: fontFamilySchema,
  headingFontFamily: fontFamilySchema.optional(),
  baseFontSize: z.number().min(14).max(18),
  headingScale: z.number().min(1.125).max(1.5),
});

// Theme settings
export const themeSettingsSchema = z.object({
  templateId: themeTemplateIdSchema,
  colors: themeColorsSchema,
  typography: typographySettingsSchema,
  layout: layoutVariantSchema,
  borderRadius: z.enum(['none', 'sm', 'md', 'lg', 'xl']),
  customCSS: z.string().optional(),
});

// CTA Button
export const ctaButtonSchema = z.object({
  text: z.string(),
  link: z.string(),
  variant: z.enum(['primary', 'secondary', 'outline']),
});

// Hero Section
export const heroSectionSchema = z.object({
  enabled: z.boolean(),
  style: heroStyleSchema,
  layout: heroLayoutSchema.optional(),
  title: z.string(),
  subtitle: z.string().optional(),
  backgroundImage: z.string().optional(),
  backgroundGradient: z.string().optional(),
  overlayOpacity: z.number().min(0).max(100),
  primaryCTA: ctaButtonSchema.optional(),
  secondaryCTA: ctaButtonSchema.optional(),
  alignment: z.enum(['left', 'center', 'right']),
  minHeight: z.enum(['sm', 'md', 'lg', 'xl']),
  videoUrl: z.string().optional(),
  enableParallax: z.boolean().optional(),
  enableTypingEffect: z.boolean().optional(),
  typingTexts: z.array(z.string()).optional(),
  splitImage: z.string().optional(),
});

// Categories Section
export const categoriesSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string(),
  layout: z.enum(['grid', 'carousel', 'list']),
  showCount: z.boolean(),
  limit: z.number().min(3).max(12),
});

// Featured Products Section
export const featuredProductsSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string(),
  layout: z.enum(['grid', 'carousel', 'masonry']),
  cardStyle: productCardStyleSchema,
  limit: z.number().min(3).max(12),
  showFilters: z.boolean(),
});

// Discount Banner
export const discountBannerSchema = z.object({
  text: z.string(),
  backgroundColor: z.string(),
  textColor: z.string(),
  link: z.string().optional(),
});

// Discount Banners Section
export const discountBannersSectionSchema = z.object({
  enabled: z.boolean(),
  banners: z.array(discountBannerSchema).max(5),
});

// Trust Badge
export const trustBadgeSchema = z.object({
  icon: trustBadgeIconSchema,
  text: z.string(),
});

// Trust Badges Section
export const trustBadgesSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string(),
  badges: z.array(trustBadgeSchema).max(6),
});

// Newsletter Section
export const newsletterSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string(),
  description: z.string(),
  placeholder: z.string(),
  buttonText: z.string(),
  backgroundImage: z.string().optional(),
});

// Testimonial
export const testimonialSchema = z.object({
  name: z.string(),
  role: z.string(),
  content: z.string(),
  rating: z.number().min(1).max(5),
  avatar: z.string().optional(),
});

// Testimonials Section
export const testimonialsSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string(),
  items: z.array(testimonialSchema).max(10),
});

// Social Proof Item
export const socialProofItemSchema = z.object({
  name: z.string(),
  logo: z.string(),
  link: z.string().optional(),
});

// Social Proof Section
export const socialProofSectionSchema = z.object({
  enabled: z.boolean(),
  title: z.string(),
  items: z.array(socialProofItemSchema).max(12),
});

// Footer Link
export const footerLinkSchema = z.object({
  text: z.string(),
  href: z.string(),
});

// Footer Link Group
export const footerLinkGroupSchema = z.object({
  title: z.string(),
  links: z.array(footerLinkSchema),
});

// Social Link
export const socialLinkSchema = z.object({
  platform: z.enum(['facebook', 'twitter', 'instagram', 'linkedin', 'youtube', 'tiktok']),
  url: z.string(),
});

// Footer Section
export const footerSectionSchema = z.object({
  enabled: z.boolean(),
  logo: z.string().optional(),
  tagline: z.string(),
  linkGroups: z.array(footerLinkGroupSchema).max(4),
  socialLinks: z.array(socialLinkSchema),
  copyrightText: z.string(),
  showPaymentMethods: z.boolean(),
});

// Section IDs
export const sectionIdSchema = z.enum([
  'hero',
  'trustBadges',
  'categories',
  'featuredProducts',
  'testimonials',
  'brands',
  'newsletter',
  'discountBanners',
  'content',
]);

// Complete Storefront Config Schema
export const storefrontConfigSchema = z.object({
  version: z.number(),
  sectionOrder: z.array(sectionIdSchema).optional(),
  theme: themeSettingsSchema,
  hero: heroSectionSchema,
  categories: categoriesSectionSchema,
  featuredProducts: featuredProductsSectionSchema,
  discountBanners: discountBannersSectionSchema,
  trustBadges: trustBadgesSectionSchema,
  newsletter: newsletterSectionSchema,
  testimonials: testimonialsSectionSchema,
  socialProof: socialProofSectionSchema,
  footer: footerSectionSchema,
});

// Export type
export type StorefrontConfigSchema = z.infer<typeof storefrontConfigSchema>;
