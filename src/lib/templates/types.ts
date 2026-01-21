/**
 * Website Template System Types
 * 
 * TypeScript types for template categories, subcategories, and templates.
 */

import type { StorefrontConfig } from '@/lib/storefront/types';

/**
 * Template category identifiers
 */
export type TemplateCategorySlug = 
  | 'ecommerce' 
  | 'food-restaurant' 
  | 'services' 
  | 'portfolio' 
  | 'blog' 
  | 'other';

/**
 * Template subcategory identifiers
 */
export type TemplateSubcategorySlug = 
  // Ecommerce
  | 'mens-fashion'
  | 'womens-fashion'
  | 'electronics'
  | 'generic-store'
  | 'kids-baby'
  | 'home-living'
  | 'jewelry-accessories'
  | 'sports-outdoor'
  // Food & Restaurant
  | 'restaurant'
  | 'cafe-bakery'
  | 'food-delivery'
  | 'grocery'
  // Services
  | 'salon-spa'
  | 'consulting'
  | 'healthcare'
  | 'fitness'
  | 'education'
  // Portfolio
  | 'photography'
  | 'art-design'
  | 'personal-brand'
  // Blog
  | 'personal-blog'
  | 'magazine'
  | 'news'
  // Other
  | 'event'
  | 'nonprofit'
  | 'landing-page';

/**
 * Template category with icon and description
 */
export interface TemplateCategory {
  id: string;
  name: string;
  slug: TemplateCategorySlug;
  description?: string;
  icon: string;
  image?: string;
  sortOrder: number;
  isActive: boolean;
  subcategoriesCount?: number;
  templatesCount?: number;
}

/**
 * Template subcategory
 */
export interface TemplateSubcategory {
  id: string;
  categoryId: string;
  name: string;
  slug: TemplateSubcategorySlug;
  description?: string;
  icon?: string;
  image?: string;
  sortOrder: number;
  isActive: boolean;
  templatesCount?: number;
  category?: TemplateCategory;
}

/**
 * Template color scheme option
 */
export interface TemplateColorScheme {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
}

/**
 * Template feature
 */
export interface TemplateFeature {
  id: string;
  name: string;
  description?: string;
  icon?: string;
}

/**
 * Sample product for template preview
 */
export interface TemplateSampleProduct {
  name: string;
  description?: string;
  price: number;
  compareAtPrice?: number;
  image: string;
  category?: string;
}

/**
 * Sample category for template preview
 */
export interface TemplateSampleCategory {
  name: string;
  slug: string;
  image?: string;
  productCount?: number;
}

/**
 * Full store template definition
 */
export interface StoreTemplate {
  id: string;
  subcategoryId: string;
  subcategory?: TemplateSubcategory;
  
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  
  // Visuals
  thumbnailUrl?: string;
  previewImages: string[];
  demoUrl?: string;
  
  // Configuration
  storefrontConfig: StorefrontConfig;
  sampleProducts?: TemplateSampleProduct[];
  sampleCategories?: TemplateSampleCategory[];
  
  // Metadata
  tags: string[];
  features: TemplateFeature[];
  colorSchemes: TemplateColorScheme[];
  
  // Pricing
  isPremium: boolean;
  price: number;
  
  // Stats
  usageCount: number;
  rating: number;
  reviewCount: number;
  
  // Status
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Template usage record
 */
export interface StoreTemplateUsage {
  id: string;
  storeId: string;
  templateId: string;
  template?: StoreTemplate;
  appliedAt: Date;
  appliedBy?: string;
  configSnapshot?: StorefrontConfig;
}

/**
 * Storefront draft for save/publish workflow
 */
export interface StorefrontDraft {
  id: string;
  storeId: string;
  configJson: StorefrontConfig;
  lastEditedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Template filter options
 */
export interface TemplateFilters {
  categorySlug?: TemplateCategorySlug;
  subcategorySlug?: TemplateSubcategorySlug;
  isPremium?: boolean;
  isFeatured?: boolean;
  tags?: string[];
  search?: string;
  sortBy?: 'popular' | 'newest' | 'rating' | 'name';
  sortOrder?: 'asc' | 'desc';
}

/**
 * Paginated template response
 */
export interface PaginatedTemplates {
  templates: StoreTemplate[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Template gallery state
 */
export interface TemplateGalleryState {
  selectedCategory: TemplateCategorySlug | null;
  selectedSubcategory: TemplateSubcategorySlug | null;
  selectedTemplate: StoreTemplate | null;
  filters: TemplateFilters;
  isLoading: boolean;
  error: string | null;
}

/**
 * Apply template request
 */
export interface ApplyTemplateRequest {
  storeId: string;
  templateId: string;
  options?: {
    keepExistingProducts?: boolean;
    applySampleProducts?: boolean;
    applySampleCategories?: boolean;
    colorSchemeId?: string;
  };
}

/**
 * Apply template response
 */
export interface ApplyTemplateResponse {
  success: boolean;
  message: string;
  storeId: string;
  templateId: string;
  appliedConfig?: StorefrontConfig;
}
