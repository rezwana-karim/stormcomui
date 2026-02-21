/**
 * Storefront Configuration Types
 * 
 * TypeScript types for storefront customization settings.
 * These define the JSON structure stored in Store.storefrontConfig
 */

// Theme template identifiers
export type ThemeTemplateId =
  | 'modern'
  | 'classic'
  | 'bold'
  | 'elegant'
  | 'minimal'
  | 'boutique'
  | 'food'
  | 'fashion'
  | 'electronics'
  | 'wellness'
  | 'furniture'
  | 'sports'
  | 'beauty'
  | 'bookshop'
  | 'ecommerce'
  // v2 category-led themes
  | 'electronics-neo'
  | 'fashion-editorial'
  | 'beauty-luxe'
  | 'food-fresh'
  | 'furniture-scandi'
  | 'wellness-calm'
  // v3 unique industry themes (2026-02)
  | 'sustainable-earth'
  | 'luxury-noir'
  | 'kids-playful'
  | 'pets-friendly'
  | 'automotive-bold'
  | 'artisan-craft'
  // v3 imported themes (derived from external repos)
  | 'dapper-divine'
  | 'aura-style';

// Industry category for marketplace filtering
export type IndustryCategory =
  | 'general'
  | 'food'
  | 'fashion'
  | 'technology'
  | 'health'
  | 'home'
  | 'sports'
  | 'beauty'
  | 'education'
  // v3 new industries (2026-02)
  | 'sustainable'
  | 'luxury'
  | 'kids'
  | 'pets'
  | 'automotive'
  | 'artisan';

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
  | 'geist'
  | 'cormorant';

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
  colorsDark?: ThemeColors;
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
  /** Footer layout variant */
  layout?: 'standard' | 'centered' | 'minimal' | 'columns';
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
 * Content section with blocks
 * A flexible section that can contain any combination of blocks
 */
export interface ContentSection {
  enabled: boolean;
  title?: string;
  subtitle?: string;
  blocks: Block[];
  backgroundColor?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  maxWidth?: 'full' | 'xl' | '2xl' | '4xl' | '6xl';
}

/**
 * Color scheme definition for theme presets
 */
export interface ColorScheme {
  id: string;
  name: string;
  colors: {
    background: string;
    foreground: string;
    primary: string;
    secondary: string;
    accent: string;
    muted: string;
  };
}

/**
 * Block type identifiers
 * Blocks are reusable content components that can be added to sections
 */
export type BlockType =
  | 'text'
  | 'image'
  | 'image-with-text'
  | 'video'
  | 'cta-button'
  | 'spacer'
  | 'divider'
  | 'feature-grid'
  | 'icon-list';

/**
 * Base block configuration
 * All block types extend from this base interface
 */
export interface BaseBlock {
  id: string;
  type: BlockType;
  enabled: boolean;
  order: number;  // For ordering within a section
}

/**
 * Text block - Rich text content
 */
export interface TextBlock extends BaseBlock {
  type: 'text';
  content: string;  // HTML content
  alignment: 'left' | 'center' | 'right';
  fontSize: 'sm' | 'base' | 'lg' | 'xl';
}

/**
 * Image block - Single image with caption
 */
export interface ImageBlock extends BaseBlock {
  type: 'image';
  imageUrl: string;
  altText: string;
  caption?: string;
  link?: string;
  aspectRatio: '16:9' | '4:3' | '1:1' | 'auto';
}

/**
 * Image with text block - Image + text side by side
 */
export interface ImageWithTextBlock extends BaseBlock {
  type: 'image-with-text';
  imageUrl: string;
  altText: string;
  imagePosition: 'left' | 'right';
  title: string;
  content: string;
  ctaText?: string;
  ctaLink?: string;
}

/**
 * Video block - Embedded video
 */
export interface VideoBlock extends BaseBlock {
  type: 'video';
  videoUrl: string;  // YouTube, Vimeo, or direct URL
  title?: string;
  aspectRatio: '16:9' | '4:3' | '1:1';
  autoplay?: boolean;
}

/**
 * CTA Button block - Call to action button
 */
export interface CTAButtonBlock extends BaseBlock {
  type: 'cta-button';
  text: string;
  link: string;
  variant: 'primary' | 'secondary' | 'outline';
  alignment: 'left' | 'center' | 'right';
  size: 'sm' | 'md' | 'lg';
}

/**
 * Spacer block - Add vertical spacing
 */
export interface SpacerBlock extends BaseBlock {
  type: 'spacer';
  height: number;  // Height in pixels
}

/**
 * Divider block - Horizontal line
 */
export interface DividerBlock extends BaseBlock {
  type: 'divider';
  style: 'solid' | 'dashed' | 'dotted';
  thickness: number;  // Thickness in pixels
  color?: string;  // Optional custom color
}

/**
 * Feature grid block - Grid of features with icons
 */
export interface FeatureGridBlock extends BaseBlock {
  type: 'feature-grid';
  columns: 2 | 3 | 4;
  features: Array<{
    id: string;
    icon: TrustBadgeIcon;
    title: string;
    description: string;
  }>;
}

/**
 * Icon list block - List with icons
 */
export interface IconListBlock extends BaseBlock {
  type: 'icon-list';
  items: Array<{
    id: string;
    icon: TrustBadgeIcon;
    text: string;
  }>;
}

/**
 * Union type of all block types
 */
export type Block =
  | TextBlock
  | ImageBlock
  | ImageWithTextBlock
  | VideoBlock
  | CTAButtonBlock
  | SpacerBlock
  | DividerBlock
  | FeatureGridBlock
  | IconListBlock;

/* SectionId moved below CurrencyConfig, NewArrivals, BestSellers */

/**
 * Currency configuration for storefront
 */
export interface CurrencyConfig {
  code: string;       // ISO 4217 currency code (e.g., 'USD', 'BDT', 'EUR')
  symbol: string;     // Currency symbol (e.g., '$', '৳', '€')
  symbolPosition: 'before' | 'after';  // Symbol placement relative to amount
  decimalSeparator: string;    // '.' or ','
  thousandsSeparator: string;  // ',' or '.' or ' '
  decimalPlaces: number;       // Number of decimal places (0-4)
}

/**
 * Section identifier for ordering
 */
export type SectionId = 
  | 'hero'
  | 'trustBadges'
  | 'categories'
  | 'featuredProducts'
  | 'newArrivals'
  | 'bestSellers'
  | 'testimonials'
  | 'brands'
  | 'newsletter'
  | 'discountBanners'
  | 'content'
  // ── New block-based sections (from UI block library) ─────────────────
  | 'features'
  | 'reviews'
  | 'stats'
  | 'ctaSection'
  | 'promoSection'
  | 'incentives';

/**
 * New Arrivals section configuration
 */
export interface NewArrivalsSection {
  enabled: boolean;
  title: string;
  subtitle?: string;
  showViewAll: boolean;
  productsCount: number;
  columns: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
}

/**
 * Best Sellers section configuration
 */
export interface BestSellersSection {
  enabled: boolean;
  title: string;
  subtitle?: string;
  showViewAll: boolean;
  productsCount: number;
  columns: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
}

/**
 * Complete storefront configuration
 */
export interface StorefrontConfig {
  version: number;  // Schema version for migrations
  sectionOrder: SectionId[];  // Ordered array of section IDs for reordering
  currency: CurrencyConfig;   // Store currency settings
  theme: ThemeSettings;
  hero: HeroSection;
  featuredProducts: FeaturedProductsSection;
  newArrivals: NewArrivalsSection;
  bestSellers: BestSellersSection;
  categories: CategoriesSection;
  discountBanners: DiscountBanner[];
  trustBadges: TrustBadgesSection;
  footer: FooterConfig;
  // Announcement bar (top of page)
  announcement?: AnnouncementBarConfig;
  // Optional sections
  newsletter?: NewsletterSection;
  testimonials?: TestimonialsSection;
  brands?: BrandsSection;
  content?: ContentSection;
}

/**
 * Announcement bar configuration
 */
export interface AnnouncementBarConfig {
  enabled: boolean;
  message: string;
  link?: string;
  dismissible?: boolean;
}

/**
 * Theme template definition (for presets)
 */
export interface ThemeTemplate {
  id: ThemeTemplateId;
  name: string;
  description: string;
  preview?: string;
  industry: IndustryCategory;
  tags: string[];
  theme: ThemeSettings;
  defaultHero: Partial<HeroSection>;
  defaultProductCard: ProductCardStyle;
}

