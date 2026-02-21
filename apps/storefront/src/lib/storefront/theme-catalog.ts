/**
 * Storefront Theme Catalog
 *
 * Centralised registry of industry labels, font display names, layout options,
 * and marketplace metadata. Both the theme marketplace panel and the theme
 * selector import from here so the two UIs stay consistent.
 */

import type { IndustryCategory, FontFamily, LayoutVariant } from './types';

// ── Industry metadata ─────────────────────────────────────────────────

export interface IndustryMeta {
  label: string;
  description: string;
}

export const INDUSTRY_META: Record<IndustryCategory, IndustryMeta> = {
  general: { label: 'General', description: 'Versatile themes for any store' },
  food: { label: 'Food', description: 'Restaurants, bakeries, and food delivery' },
  fashion: { label: 'Fashion', description: 'Apparel, accessories, and lookbooks' },
  technology: { label: 'Tech', description: 'Gadgets, software, and electronics' },
  health: { label: 'Wellness', description: 'Health, organic, and natural products' },
  home: { label: 'Home', description: 'Furniture, décor, and home goods' },
  sports: { label: 'Sports', description: 'Athletic gear and outdoor equipment' },
  beauty: { label: 'Beauty', description: 'Skincare, cosmetics, and beauty brands' },
  education: { label: 'Books', description: 'Bookstores and educational content' },
  // v3 new industries (2026-02)
  sustainable: { label: 'Sustainable', description: 'Eco-friendly and ethical products' },
  luxury: { label: 'Luxury', description: 'Premium and high-end products' },
  kids: { label: 'Kids', description: 'Children\'s products, toys, and baby goods' },
  pets: { label: 'Pets', description: 'Pet supplies, food, and accessories' },
  automotive: { label: 'Automotive', description: 'Auto parts, vehicles, and accessories' },
  artisan: { label: 'Artisan', description: 'Handmade, crafts, and unique goods' },
};

export function getIndustryLabel(industry: string): string {
  if (industry === 'all') return 'All';
  return INDUSTRY_META[industry as IndustryCategory]?.label ?? industry;
}

// ── Font family metadata ──────────────────────────────────────────────

export interface FontMeta {
  label: string;
  category: 'sans-serif' | 'serif';
}

export const FONT_META: Record<FontFamily, FontMeta> = {
  geist: { label: 'Geist (Default)', category: 'sans-serif' },
  inter: { label: 'Inter', category: 'sans-serif' },
  roboto: { label: 'Roboto', category: 'sans-serif' },
  poppins: { label: 'Poppins', category: 'sans-serif' },
  montserrat: { label: 'Montserrat', category: 'sans-serif' },
  playfair: { label: 'Playfair Display', category: 'serif' },
  cormorant: { label: 'Cormorant Garamond', category: 'serif' },
};

export const FONT_FAMILIES = Object.entries(FONT_META) as Array<
  [FontFamily, FontMeta]
>;

// ── Layout metadata ───────────────────────────────────────────────────

export interface LayoutMeta {
  label: string;
  description: string;
}

export const LAYOUT_META: Record<LayoutVariant, LayoutMeta> = {
  'full-width': { label: 'Full Width', description: 'Content spans the full viewport width' },
  boxed: { label: 'Boxed', description: 'Content constrained to a fixed maximum width' },
  centered: { label: 'Centered', description: 'Narrow centered content column' },
};

// ── Border radius metadata ────────────────────────────────────────────

export const RADIUS_OPTIONS = [
  { value: 'none', label: 'None (Sharp)' },
  { value: 'sm', label: 'Small' },
  { value: 'md', label: 'Medium' },
  { value: 'lg', label: 'Large' },
  { value: 'xl', label: 'Extra Large' },
] as const;

// ── Marketplace mock stats (deterministic) ────────────────────────────

export interface TemplateStats {
  downloads: number;
  rating: number;
}

export const TEMPLATE_STATS: Record<string, TemplateStats> = {
  modern: { downloads: 850, rating: 4.8 },
  classic: { downloads: 720, rating: 4.6 },
  bold: { downloads: 540, rating: 4.7 },
  elegant: { downloads: 980, rating: 4.9 },
  minimal: { downloads: 630, rating: 4.5 },
  boutique: { downloads: 410, rating: 4.7 },
  food: { downloads: 380, rating: 4.6 },
  fashion: { downloads: 920, rating: 4.8 },
  electronics: { downloads: 670, rating: 4.7 },
  wellness: { downloads: 310, rating: 4.5 },
  furniture: { downloads: 290, rating: 4.4 },
  sports: { downloads: 450, rating: 4.6 },
  beauty: { downloads: 560, rating: 4.8 },
  bookshop: { downloads: 260, rating: 4.5 },
  ecommerce: { downloads: 1100, rating: 4.9 },
  // v2 category-led themes
  'electronics-neo': { downloads: 120, rating: 4.9 },
  'fashion-editorial': { downloads: 95, rating: 4.8 },
  'beauty-luxe': { downloads: 110, rating: 4.9 },
  'food-fresh': { downloads: 85, rating: 4.7 },
  'furniture-scandi': { downloads: 75, rating: 4.8 },
  'wellness-calm': { downloads: 90, rating: 4.8 },
  // v3 unique industry themes (2026-02)
  'sustainable-earth': { downloads: 45, rating: 4.9 },
  'luxury-noir': { downloads: 65, rating: 4.9 },
  'kids-playful': { downloads: 55, rating: 4.8 },
  'pets-friendly': { downloads: 50, rating: 4.7 },
  'automotive-bold': { downloads: 40, rating: 4.8 },
  'artisan-craft': { downloads: 60, rating: 4.9 },
  // v4 prebuilt themes (light + dark palettes)
  'dapper-divine': { downloads: 30, rating: 4.9 },
  'aura-style': { downloads: 25, rating: 4.8 },
};

export const DEFAULT_STATS: TemplateStats = { downloads: 100, rating: 4.5 };

export function getTemplateStats(templateId: string): TemplateStats {
  return TEMPLATE_STATS[templateId] ?? DEFAULT_STATS;
}
