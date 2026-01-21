/**
 * Storefront Configuration Types
 * 
 * TypeScript types for storefront customization settings.
 * These define the JSON structure stored in Store.storefrontConfig
 */

// Theme template identifiers
export type ThemeTemplateId = 'modern' | 'classic' | 'bold' | 'elegant' | 'minimal' | 'boutique';

// Layout variants
export type LayoutVariant = 'full-width' | 'boxed' | 'centered';

// Hero styles
export type HeroStyle = 'gradient' | 'image' | 'minimal' | 'split' | 'video';

// Hero layout variants for split hero
export type HeroLayout = 'default' | 'split-left' | 'split-right';

// Product card styles
export type ProductCardStyle = 'standard' | 'overlay' | 'minimal' | 'detailed';

// Font family options
export type FontFamily = 
  | 'inter' 
  | 'roboto' 
  | 'poppins' 
  | 'playfair' 
  | 'montserrat'
  | 'geist';

// Trust badge icon types
export type TrustBadgeIcon = 
  | 'truck' 
  | 'shield' 
  | 'star' 
  | 'clock' 
  | 'heart' 
  | 'check'
  | 'refresh'
  | 'award';

/**
 * Theme color configuration
 */
export interface ThemeColors {
  primary: string;      // Primary brand color (hex)
  secondary: string;    // Secondary color (hex)
  accent: string;       // Accent/highlight color (hex)
  background: string;   // Background color (hex)
  foreground: string;   // Text/foreground color (hex)
  muted: string;        // Muted/subtle color (hex)
}

/**
 * Typography settings
 */
export interface TypographySettings {
  fontFamily: FontFamily;
  headingFontFamily?: FontFamily;
  baseFontSize: number;  // Base font size in px (14-18)
  headingScale: number;  // Scale multiplier for headings (1.125-1.5)
}

/**
 * Theme settings combining colors and typography
 */
export interface ThemeSettings {
  templateId: ThemeTemplateId;
  colors: ThemeColors;
  typography: TypographySettings;
  layout: LayoutVariant;
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  customCSS?: string;
}

/**
 * Call-to-action button configuration
 */
export interface CTAButton {
  text: string;
  link: string;
  variant: 'primary' | 'secondary' | 'outline';
}

/**
 * Hero section configuration
 */
export interface HeroSection {
  enabled: boolean;
  style: HeroStyle;
  layout?: HeroLayout;
  title: string;
  subtitle?: string;
  backgroundImage?: string;
  backgroundGradient?: string;
  overlayOpacity: number;  // 0-100
  primaryCTA?: CTAButton;
  secondaryCTA?: CTAButton;
  alignment: 'left' | 'center' | 'right';
  minHeight: 'sm' | 'md' | 'lg' | 'xl';  // sm=300px, md=400px, lg=500px, xl=600px
  // Enhanced hero options
  videoUrl?: string;  // YouTube/Vimeo URL for video background
  enableParallax?: boolean;  // Enable parallax scrolling effect
  enableTypingEffect?: boolean;  // Enable animated text typing effect
  typingTexts?: string[];  // Array of texts for typing animation
  splitImage?: string;  // Image for split hero layout
}

/**
 * Featured products section configuration
 */
export interface FeaturedProductsSection {
  enabled: boolean;
  title: string;
  subtitle?: string;
  showViewAll: boolean;
  productsCount: number;  // 4, 8, 12
  cardStyle: ProductCardStyle;
  columns: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
}

/**
 * Single discount banner configuration
 */
export interface DiscountBanner {
  id: string;
  enabled: boolean;
  text: string;
  link?: string;
  backgroundColor: string;
  textColor: string;
  position: 'top' | 'bottom';
  dismissible: boolean;
  expiresAt?: string;  // ISO date string
}

/**
 * Trust badge configuration
 */
export interface TrustBadge {
  id: string;
  enabled: boolean;
  icon: TrustBadgeIcon;
  title: string;
  description: string;
}

/**
 * Trust badges section
 */
export interface TrustBadgesSection {
  enabled: boolean;
  badges: TrustBadge[];
}

/**
 * Footer link
 */
export interface FooterLink {
  id: string;
  text: string;
  url: string;
}

/**
 * Footer link group
 */
export interface FooterLinkGroup {
  id: string;
  title: string;
  links: FooterLink[];
}

/**
 * Footer configuration
 */
export interface FooterConfig {
  showDescription: boolean;
  showContact: boolean;
  showSocialLinks: boolean;
  socialLinks?: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    youtube?: string;
    linkedin?: string;
  };
  customLinkGroups: FooterLinkGroup[];
  copyrightText?: string;
  showPoweredBy: boolean;
}

/**
 * Categories section configuration
 */
export interface CategoriesSection {
  enabled: boolean;
  title: string;
  subtitle?: string;
  showViewAll: boolean;
  maxCategories: number;  // 4, 6, 8
  displayStyle: 'grid' | 'carousel';
}

/**
 * Newsletter section configuration
 */
export interface NewsletterSection {
  enabled: boolean;
  title: string;
  subtitle?: string;
  placeholder: string;
  buttonText: string;
  successMessage: string;
  backgroundColor?: string;
  showIcon?: boolean;
}

/**
 * Single testimonial
 */
export interface Testimonial {
  id: string;
  name: string;
  role?: string;
  company?: string;
  avatar?: string;
  content: string;
  rating: number;  // 1-5
}

/**
 * Testimonials section configuration
 */
export interface TestimonialsSection {
  enabled: boolean;
  title: string;
  subtitle?: string;
  testimonials: Testimonial[];
  displayStyle: 'carousel' | 'grid';
  autoplay?: boolean;
}

/**
 * Brand/Partner logo
 */
export interface BrandLogo {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl?: string;
}

/**
 * Brands carousel section configuration
 */
export interface BrandsSection {
  enabled: boolean;
  title?: string;
  subtitle?: string;
  brands: BrandLogo[];
  grayscale?: boolean;
  autoplay?: boolean;
}

/**
 * Complete storefront configuration
 */
export interface StorefrontConfig {
  version: number;  // Schema version for migrations
  theme: ThemeSettings;
  hero: HeroSection;
  featuredProducts: FeaturedProductsSection;
  categories: CategoriesSection;
  discountBanners: DiscountBanner[];
  trustBadges: TrustBadgesSection;
  footer: FooterConfig;
  // New sections
  newsletter?: NewsletterSection;
  testimonials?: TestimonialsSection;
  brands?: BrandsSection;
  // Category page builder
  categoryPages?: CategoryPageConfig;
  categoryOverrides?: CategoryOverride[];
}

/**
 * Theme template definition (for presets)
 */
export interface ThemeTemplate {
  id: ThemeTemplateId;
  name: string;
  description: string;
  preview?: string;  // Preview image URL
  theme: ThemeSettings;
  defaultHero: Partial<HeroSection>;
  defaultProductCard: ProductCardStyle;
}

// ============================================================================
// CATEGORY PAGE BUILDER TYPES
// ============================================================================

/**
 * Category page layout options
 */
export type CategoryPageLayout = 'grid' | 'list' | 'masonry';

/**
 * Filter display style
 */
export type FilterDisplayStyle = 'sidebar' | 'topbar' | 'drawer' | 'modal';

/**
 * Sort option for products
 */
export interface SortOption {
  id: string;
  label: string;
  value: string;
  direction: 'asc' | 'desc';
  enabled: boolean;
}

/**
 * Filter configuration for category pages
 */
export interface CategoryFilterConfig {
  enabled: boolean;
  displayStyle: FilterDisplayStyle;
  position: 'left' | 'right';
  collapsible: boolean;
  showCount: boolean;
  
  // Filter types
  priceFilter: {
    enabled: boolean;
    showSlider: boolean;
    showInputs: boolean;
    presetRanges?: { min: number; max: number; label: string }[];
  };
  
  sizeFilter: {
    enabled: boolean;
    displayStyle: 'chips' | 'dropdown' | 'checkboxes';
    showAvailableOnly: boolean;
  };
  
  colorFilter: {
    enabled: boolean;
    displayStyle: 'swatches' | 'dropdown' | 'checkboxes';
    showColorName: boolean;
  };
  
  brandFilter: {
    enabled: boolean;
    displayStyle: 'dropdown' | 'checkboxes' | 'search';
    showLogo: boolean;
  };
  
  ratingFilter: {
    enabled: boolean;
    displayStyle: 'stars' | 'dropdown';
  };
  
  customFilters: CustomFilterConfig[];
}

/**
 * Custom filter configuration
 */
export interface CustomFilterConfig {
  id: string;
  name: string;
  attributeKey: string;
  displayStyle: 'dropdown' | 'checkboxes' | 'chips';
  enabled: boolean;
}

/**
 * Category hero section configuration
 */
export interface CategoryHeroConfig {
  enabled: boolean;
  style: 'banner' | 'minimal' | 'split' | 'gradient';
  showImage: boolean;
  showBreadcrumb: boolean;
  showProductCount: boolean;
  showDescription: boolean;
  height: 'sm' | 'md' | 'lg';
  overlayOpacity: number;
  textAlignment: 'left' | 'center' | 'right';
  showSubcategories: boolean;
  subcategoryStyle: 'cards' | 'pills' | 'links';
}

/**
 * Product card configuration for category pages
 */
export interface CategoryProductCardConfig {
  style: ProductCardStyle;
  showQuickView: boolean;
  showWishlist: boolean;
  showAddToCart: boolean;
  showRating: boolean;
  showBrand: boolean;
  showBadges: boolean;
  showComparePrice: boolean;
  hoverEffect: 'none' | 'zoom' | 'slide' | 'overlay';
  imageAspectRatio: '1:1' | '4:3' | '3:4' | '16:9';
}

/**
 * Product grid configuration
 */
export interface CategoryGridConfig {
  layout: CategoryPageLayout;
  columns: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
  gap: 'sm' | 'md' | 'lg';
  showPagination: boolean;
  paginationStyle: 'numbers' | 'loadMore' | 'infinite';
  productsPerPage: number;
  sortOptions: SortOption[];
  defaultSort: string;
}

/**
 * Quick view modal configuration
 */
export interface QuickViewConfig {
  enabled: boolean;
  showImages: boolean;
  showVariants: boolean;
  showDescription: boolean;
  showAddToCart: boolean;
  showWishlist: boolean;
  showShare: boolean;
}

/**
 * Size guide configuration
 */
export interface SizeGuideConfig {
  enabled: boolean;
  showInProductCard: boolean;
  showInQuickView: boolean;
  showInProductPage: boolean;
  customSizeChart?: {
    headers: string[];
    rows: string[][];
  };
}

/**
 * Featured products section for category pages
 */
export interface CategoryFeaturedConfig {
  enabled: boolean;
  title: string;
  displayStyle: 'carousel' | 'grid';
  maxProducts: number;
  position: 'top' | 'bottom';
}

/**
 * Promotional banner for category pages
 */
export interface CategoryPromoConfig {
  enabled: boolean;
  banners: {
    id: string;
    title: string;
    subtitle?: string;
    image?: string;
    link?: string;
    backgroundColor: string;
    textColor: string;
    position: 'top' | 'middle' | 'bottom';
  }[];
}

/**
 * Complete category page configuration
 */
export interface CategoryPageConfig {
  version: number;
  hero: CategoryHeroConfig;
  filters: CategoryFilterConfig;
  productCard: CategoryProductCardConfig;
  grid: CategoryGridConfig;
  quickView: QuickViewConfig;
  sizeGuide: SizeGuideConfig;
  featured: CategoryFeaturedConfig;
  promo: CategoryPromoConfig;
  
  // SEO & Meta
  seo: {
    titleTemplate: string;  // e.g., "{category} - {store}"
    descriptionTemplate: string;
    showStructuredData: boolean;
  };
}

/**
 * Category-specific overrides (per category customization)
 */
export interface CategoryOverride {
  categoryId: string;
  categorySlug: string;
  config: Partial<CategoryPageConfig>;
}
