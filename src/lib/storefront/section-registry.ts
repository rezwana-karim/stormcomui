/**
 * Section Registry
 *
 * Central configuration for all available sections that can be added to the storefront.
 * Provides metadata, categories, and filtering capabilities for the "Add Section" modal.
 */

import type { SectionId } from './types';

/**
 * Section category for organization
 */
export type SectionCategory =
  | 'header'
  | 'content'
  | 'commerce'
  | 'marketing'
  | 'social'
  | 'footer';

/**
 * Section registry entry with metadata
 */
export interface SectionRegistryEntry {
  id: SectionId;
  name: string;
  description: string;
  category: SectionCategory;
  icon: string; // Lucide icon name
  preview?: string; // Preview image URL
  tags: string[]; // For search/filtering
  isEnabled: boolean; // Can be toggled on/off
  isPremium?: boolean; // Premium feature flag
  defaultEnabled: boolean; // Default state for new stores
}

/**
 * Complete section registry
 */
export const SECTION_REGISTRY: SectionRegistryEntry[] = [
  // Header Section
  {
    id: 'hero',
    name: 'Hero Section',
    description: 'Large banner with headline, description, and call-to-action buttons',
    category: 'header',
    icon: 'LayoutDashboard',
    tags: ['banner', 'header', 'cta', 'hero', 'landing'],
    isEnabled: true,
    defaultEnabled: true,
  },

  // Commerce Sections
  {
    id: 'featuredProducts',
    name: 'Featured Products',
    description: 'Showcase your best-selling or featured products in a grid',
    category: 'commerce',
    icon: 'ShoppingBag',
    tags: ['products', 'shop', 'commerce', 'featured', 'bestsellers'],
    isEnabled: true,
    defaultEnabled: true,
  },
  {
    id: 'categories',
    name: 'Product Categories',
    description: 'Display product categories with images for easy navigation',
    category: 'commerce',
    icon: 'LayoutGrid',
    tags: ['categories', 'navigation', 'browse', 'collections'],
    isEnabled: true,
    defaultEnabled: true,
  },

  // Marketing Sections
  {
    id: 'discountBanners',
    name: 'Discount Banners',
    description: 'Promotional banners for sales, discounts, and special offers',
    category: 'marketing',
    icon: 'Tag',
    tags: ['discount', 'sale', 'promotion', 'banner', 'offer'],
    isEnabled: true,
    defaultEnabled: false,
  },
  {
    id: 'trustBadges',
    name: 'Trust Badges',
    description: 'Build credibility with trust badges (secure payment, free shipping, etc.)',
    category: 'marketing',
    icon: 'Shield',
    tags: ['trust', 'badges', 'security', 'shipping', 'guarantee'],
    isEnabled: true,
    defaultEnabled: true,
  },
  {
    id: 'newsletter',
    name: 'Newsletter Signup',
    description: 'Collect email addresses with a subscription form',
    category: 'marketing',
    icon: 'Mail',
    tags: ['email', 'newsletter', 'subscribe', 'signup', 'form'],
    isEnabled: true,
    defaultEnabled: false,
  },

  // Social Proof Sections
  {
    id: 'testimonials',
    name: 'Customer Testimonials',
    description: 'Display customer reviews and ratings to build trust',
    category: 'social',
    icon: 'MessageSquare',
    tags: ['reviews', 'testimonials', 'ratings', 'feedback', 'social proof'],
    isEnabled: true,
    defaultEnabled: false,
  },
  {
    id: 'brands',
    name: 'Brand Logos',
    description: 'Showcase partner brands or media logos in a carousel',
    category: 'social',
    icon: 'Sparkles',
    tags: ['brands', 'partners', 'logos', 'carousel', 'media'],
    isEnabled: true,
    defaultEnabled: false,
  },

  // Content Sections
  {
    id: 'content',
    name: 'Custom Content',
    description: 'Flexible section with text, images, videos, and more',
    category: 'content',
    icon: 'FileText',
    tags: ['content', 'text', 'image', 'video', 'custom', 'blocks'],
    isEnabled: true,
    defaultEnabled: false,
  },
];

/**
 * Section categories with metadata
 */
export const SECTION_CATEGORIES: Array<{
  id: SectionCategory;
  name: string;
  description: string;
  icon: string;
}> = [
  {
    id: 'header',
    name: 'Header',
    description: 'Hero banners and top sections',
    icon: 'LayoutDashboard',
  },
  {
    id: 'commerce',
    name: 'Commerce',
    description: 'Product displays and shopping features',
    icon: 'ShoppingCart',
  },
  {
    id: 'marketing',
    name: 'Marketing',
    description: 'Promotions and conversion elements',
    icon: 'Target',
  },
  {
    id: 'social',
    name: 'Social Proof',
    description: 'Reviews, testimonials, and trust signals',
    icon: 'Users',
  },
  {
    id: 'content',
    name: 'Content',
    description: 'Text, images, and media blocks',
    icon: 'FileText',
  },
  {
    id: 'footer',
    name: 'Footer',
    description: 'Footer sections and links',
    icon: 'PanelBottom',
  },
];

/**
 * Get a section by ID
 */
export function getSection(id: SectionId): SectionRegistryEntry | undefined {
  return SECTION_REGISTRY.find((section) => section.id === id);
}

/**
 * Get sections by category
 */
export function getSectionsByCategory(
  category: SectionCategory,
): SectionRegistryEntry[] {
  return SECTION_REGISTRY.filter((section) => section.category === category);
}

/**
 * Search sections by query (name, description, or tags)
 */
export function searchSections(query: string): SectionRegistryEntry[] {
  const lowerQuery = query.toLowerCase().trim();
  if (!lowerQuery) return SECTION_REGISTRY;

  return SECTION_REGISTRY.filter((section) => {
    const searchableText = [
      section.name,
      section.description,
      ...section.tags,
    ]
      .join(' ')
      .toLowerCase();

    return searchableText.includes(lowerQuery);
  });
}

/**
 * Filter sections by availability and premium status
 */
export function filterSections(filters: {
  category?: SectionCategory;
  enabled?: boolean;
  premium?: boolean;
}): SectionRegistryEntry[] {
  return SECTION_REGISTRY.filter((section) => {
    if (filters.category && section.category !== filters.category) {
      return false;
    }
    if (
      filters.enabled !== undefined &&
      section.isEnabled !== filters.enabled
    ) {
      return false;
    }
    if (filters.premium !== undefined) {
      const isPremium = section.isPremium ?? false;
      if (isPremium !== filters.premium) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Get section icon component name
 */
export function getSectionIcon(id: SectionId): string {
  const section = getSection(id);
  return section?.icon ?? 'Square';
}

/**
 * Get section display name
 */
export function getSectionName(id: SectionId): string {
  const section = getSection(id);
  return section?.name ?? id;
}
