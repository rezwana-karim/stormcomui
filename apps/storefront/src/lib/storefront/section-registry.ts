/**
 * Section Registry
 *
 * Central catalog of every section type available in the theme editor.
 * Used by the sidebar, add-section modal, and inspector to display
 * consistent metadata (icon, label, description, category).
 */

import type { SectionId } from './types';
import {
  Image,
  ShieldCheck,
  LayoutGrid,
  Tag,
  Star,
  BadgeCheck,
  Mail,
  Percent,
  FileText,
  Sparkles,
  MessageSquareQuote,
  BarChart3,
  Megaphone,
  Gift,
  Truck,
  type LucideIcon,
} from 'lucide-react';

export type SectionCategory =
  | 'header'
  | 'commerce'
  | 'marketing'
  | 'social'
  | 'content';

export interface SectionRegistryEntry {
  id: SectionId;
  label: string;
  description: string;
  icon: LucideIcon;
  category: SectionCategory;
  defaultEnabled: boolean;
  /** Sections that cannot be removed (e.g., hero) */
  required?: boolean;
}

export const SECTION_REGISTRY: SectionRegistryEntry[] = [
  {
    id: 'hero',
    label: 'Hero Banner',
    description: 'Full-width banner with heading, subheading, and CTA buttons',
    icon: Image,
    category: 'header',
    defaultEnabled: true,
    required: true,
  },
  {
    id: 'trustBadges',
    label: 'Trust Badges',
    description: 'Icons with text highlighting shipping, security, and quality',
    icon: ShieldCheck,
    category: 'marketing',
    defaultEnabled: true,
  },
  {
    id: 'categories',
    label: 'Categories',
    description: 'Grid or carousel of product categories',
    icon: LayoutGrid,
    category: 'commerce',
    defaultEnabled: true,
  },
  {
    id: 'featuredProducts',
    label: 'Featured Products',
    description: 'Curated product cards in a responsive grid',
    icon: Tag,
    category: 'commerce',
    defaultEnabled: true,
  },
  {
    id: 'testimonials',
    label: 'Testimonials',
    description: 'Customer reviews displayed as carousel or grid',
    icon: Star,
    category: 'social',
    defaultEnabled: false,
  },
  {
    id: 'brands',
    label: 'Brands',
    description: 'Logo strip of partner or popular brands',
    icon: BadgeCheck,
    category: 'social',
    defaultEnabled: false,
  },
  {
    id: 'newsletter',
    label: 'Newsletter',
    description: 'Email signup form with heading and success message',
    icon: Mail,
    category: 'marketing',
    defaultEnabled: false,
  },
  {
    id: 'discountBanners',
    label: 'Discount Banners',
    description: 'Promotional banner bars with dismiss controls',
    icon: Percent,
    category: 'marketing',
    defaultEnabled: false,
  },
  {
    id: 'content',
    label: 'Custom Content',
    description: 'Rich content blocks: text, images, video, feature grids',
    icon: FileText,
    category: 'content',
    defaultEnabled: false,
  },
  // ── New block-based sections ─────────────────────────────────────────
  {
    id: 'features',
    label: 'Features',
    description: 'Highlight store or product selling points with icons and copy',
    icon: Sparkles,
    category: 'marketing',
    defaultEnabled: false,
  },
  {
    id: 'reviews',
    label: 'Customer Reviews',
    description: 'Product or store reviews with star ratings and breakdowns',
    icon: MessageSquareQuote,
    category: 'social',
    defaultEnabled: false,
  },
  {
    id: 'stats',
    label: 'Stats',
    description: 'Showcase key business or product metrics with large numbers',
    icon: BarChart3,
    category: 'marketing',
    defaultEnabled: false,
  },
  {
    id: 'ctaSection',
    label: 'Call to Action',
    description: 'Compelling CTA banner to drive purchases or sign-ups',
    icon: Megaphone,
    category: 'marketing',
    defaultEnabled: false,
  },
  {
    id: 'promoSection',
    label: 'Promo Section',
    description: 'Promotional full-width section with headline, description and CTAs',
    icon: Gift,
    category: 'marketing',
    defaultEnabled: false,
  },
  {
    id: 'incentives',
    label: 'Incentives',
    description: 'Free shipping, easy returns, and secure payment trust strip',
    icon: Truck,
    category: 'marketing',
    defaultEnabled: false,
  },
];

const CATEGORY_LABELS: Record<SectionCategory, string> = {
  header: 'Header',
  commerce: 'Commerce',
  marketing: 'Marketing',
  social: 'Social Proof',
  content: 'Content',
};

export function getCategoryLabel(category: SectionCategory): string {
  return CATEGORY_LABELS[category];
}

export function getSectionEntry(
  id: SectionId,
): SectionRegistryEntry | undefined {
  return SECTION_REGISTRY.find((s) => s.id === id);
}

export function getSectionsByCategory(): Map<
  SectionCategory,
  SectionRegistryEntry[]
> {
  const grouped = new Map<SectionCategory, SectionRegistryEntry[]>();
  for (const entry of SECTION_REGISTRY) {
    const list = grouped.get(entry.category) ?? [];
    list.push(entry);
    grouped.set(entry.category, list);
  }
  return grouped;
}
