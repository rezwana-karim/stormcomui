/**
 * Storefront UI Blocks – Shared Types
 *
 * All ported blocks from the tailwind-css-prebuild-ui-themes library.
 * Blocks are theme-aware: they use CSS variable-based Tailwind classes
 * (bg-primary, text-primary, etc.) instead of hard-coded palette utilities.
 *
 * Design principles:
 * – CSS variable-driven (bg-primary, text-muted-foreground, border-border, etc.)
 * – Accessible (WCAG 2.2 AA): descriptive alt text, aria-* attributes, focus rings
 * – Responsive (mobile-first)
 * – RTL-ready (avoid left/right-specific spacings where possible)
 * – Next.js 16 App Router compatible (Server + Client components as appropriate)
 * – React 19 patterns (no forwardRef, use() hook for context)
 */

// ── Common prop shapes ─────────────────────────────────────────────────

export interface StorefrontImage {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface StorefrontCTA {
  text: string;
  href: string;
  /** External link – opens in new tab with rel="noopener noreferrer" */
  external?: boolean;
}

export interface StorefrontRating {
  /** Out of 5 */
  value: number;
  count: number;
}

// ── Product ────────────────────────────────────────────────────────────

export interface BlockProduct {
  id: string;
  name: string;
  href: string;
  price: string;
  compareAtPrice?: string;
  /** Original / sale percentage: e.g. "-20%" */
  badge?: string;
  description?: string;
  options?: string;
  rating?: StorefrontRating;
  image: StorefrontImage;
  /** Additional images for gallery view */
  images?: StorefrontImage[];
  category?: string;
  isNew?: boolean;
  isBestSeller?: boolean;
  isSale?: boolean;
  inStock?: boolean;
}

// ── Category ───────────────────────────────────────────────────────────

export interface BlockCategory {
  id: string;
  name: string;
  href: string;
  description?: string;
  productCount?: number;
  image?: StorefrontImage;
}

// ── Navigation ─────────────────────────────────────────────────────────

export interface NavSection {
  id: string;
  name: string;
  items: Array<{ name: string; href: string }>;
}

export interface NavCategory {
  id: string;
  name: string;
  href?: string;
  featured?: Array<{
    name: string;
    href: string;
    imageSrc: string;
    imageAlt: string;
  }>;
  sections?: NavSection[][];
}

export interface NavPage {
  name: string;
  href: string;
}

export interface StoreNavProps {
  storeName: string;
  storeLogo?: string | null;
  homeHref: string;
  categories?: NavCategory[];
  pages?: NavPage[];
  cartCount?: number;
  onCartOpen?: () => void;
  onSearchOpen?: () => void;
  announcement?: string | null;
  announcementHref?: string | null;
}

// ── Hero ───────────────────────────────────────────────────────────────

export type HeroVariant = 'centered' | 'split-left' | 'split-right' | 'image-tiles' | 'angled' | 'full-bleed';

export interface HeroBlockProps {
  variant?: HeroVariant;
  heading: string;
  subheading?: string;
  announcement?: string;
  announcementHref?: string;
  primaryCTA?: StorefrontCTA;
  secondaryCTA?: StorefrontCTA;
  image?: StorefrontImage;
  /** Array of images for the 'image-tiles' variant */
  imageTiles?: StorefrontImage[];
  /** Background colour token. E.g. "bg-primary" or "bg-muted". Defaults to "bg-background" */
  backgroundClass?: string;
  logoSrc?: string;
}

// ── Category previews ──────────────────────────────────────────────────

export type CategoryPreviewVariant = 'three-column' | 'image-backgrounds' | 'split-images' | 'scrolling-cards';

export interface CategoryPreviewProps {
  variant?: CategoryPreviewVariant;
  categories: BlockCategory[];
  heading?: string;
  cta?: StorefrontCTA;
}

// ── Product list / grid ────────────────────────────────────────────────

export type ProductCardVariant =
  | 'standard'       // Image + title + price below
  | 'detailed'       // Full card with description, options, price
  | 'overlay'        // Image with dark overlay on hover + add-to-cart
  | 'minimal'        // Just image + subtle price below
  | 'horizontal'     // Thumbnail left, details right (list view)
  | 'tall-image'     // Tall/portrait image, name + price below;

export interface ProductCardProps extends BlockProduct {
  variant?: ProductCardVariant;
  onAddToCart?: (productId: string) => void;
  /** Show quick-view button on hover */
  showQuickView?: boolean;
  onQuickView?: (productId: string) => void;
  columns?: 2 | 3 | 4;
}

export interface ProductGridProps {
  products: BlockProduct[];
  variant?: ProductCardVariant;
  columns?: 2 | 3 | 4;
  onAddToCart?: (productId: string) => void;
  onQuickView?: (productId: string) => void;
  /** Section heading above the grid */
  heading?: string;
  cta?: StorefrontCTA;
}

// ── Category filters ───────────────────────────────────────────────────

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
  checked?: boolean;
}

export interface FilterGroup {
  id: string;
  name: string;
  type: 'checkbox' | 'radio' | 'range' | 'color';
  options: FilterOption[];
  min?: number;
  max?: number;
  currentMin?: number;
  currentMax?: number;
}

export interface ActiveFilter {
  id: string;
  label: string;
  value: string;
}

export interface CategoryFiltersProps {
  filters: FilterGroup[];
  activeFilters?: ActiveFilter[];
  resultCount?: number;
  sortOptions?: Array<{ value: string; label: string }>;
  currentSort?: string;
  onFilterChange?: (groupId: string, value: string, checked: boolean) => void;
  onClearFilter?: (filter: ActiveFilter) => void;
  onClearAll?: () => void;
  onSortChange?: (value: string) => void;
}

// ── Shopping cart ──────────────────────────────────────────────────────

export interface CartItem {
  id: string;
  name: string;
  href: string;
  color?: string;
  size?: string;
  price: string;
  quantity: number;
  imageSrc: string;
  imageAlt: string;
  inStock?: boolean;
}

export interface CartBlockProps {
  items: CartItem[];
  subtotal: string;
  shippingNote?: string;
  checkoutHref: string;
  continueShoppingHref: string;
  onUpdateQuantity?: (itemId: string, quantity: number) => void;
  onRemoveItem?: (itemId: string) => void;
  /** For slide-over variant */
  open?: boolean;
  onClose?: () => void;
}

// ── Promo / incentives ─────────────────────────────────────────────────

export interface Incentive {
  name: string;
  description: string;
  icon: 'shipping' | 'exchange' | 'gift' | 'lock' | 'support' | 'heart';
}

export interface IncentivesProps {
  headline?: string;
  incentives: Incentive[];
  /** 'strip' = horizontal strip; 'cards' = card grid */
  variant?: 'strip' | 'cards';
}

export interface PromoSectionProps {
  heading: string;
  description: string;
  primaryCTA?: StorefrontCTA;
  secondaryCTA?: StorefrontCTA;
  backgroundImage?: string;
  /** Overlay opacity 0-100 */
  overlayOpacity?: number;
  variant?: 'with-image' | 'split-image' | 'centered';
}

// ── Reviews ────────────────────────────────────────────────────────────

export interface Review {
  id: string;
  author: string;
  date: string;
  rating: number;
  title?: string;
  content: string;
  avatar?: string;
  verified?: boolean;
}

export interface ReviewsSummary {
  average: number;
  total: number;
  /** Count per star level, index 0 = 5 stars, index 4 = 1 star */
  breakdown: number[];
}

export interface ReviewsSectionProps {
  reviews: Review[];
  summary?: ReviewsSummary;
  heading?: string;
  variant?: 'simple' | 'grid' | 'with-summary';
}

// ── Footer ─────────────────────────────────────────────────────────────

export interface FooterColumn {
  title: string;
  links: Array<{ name: string; href: string }>;
}

export interface SocialLink {
  platform: 'facebook' | 'instagram' | 'twitter' | 'youtube' | 'tiktok' | 'pinterest';
  href: string;
}

export interface FooterBlockProps {
  storeName: string;
  tagline?: string;
  logoSrc?: string;
  columns?: FooterColumn[];
  socialLinks?: SocialLink[];
  copyrightText?: string;
  newsletterHeading?: string;
  newsletterSubheading?: string;
  newsletterFormAction?: string;
  variant?: 'four-column' | 'simple-centered' | 'with-newsletter' | 'dark';
}

// ── Marketing sections ─────────────────────────────────────────────────

export interface Feature {
  name: string;
  description: string;
  icon: string; // lucide icon name
}

export interface FeaturesBlockProps {
  heading: string;
  subheading?: string;
  features: Feature[];
  variant?: 'grid' | 'list' | 'offset';
  image?: StorefrontImage;
}

export interface Testimonial {
  id: string;
  content: string;
  author: string;
  role?: string;
  company?: string;
  avatar?: string;
  rating?: number;
}

export interface TestimonialsBlockProps {
  heading?: string;
  subheading?: string;
  testimonials: Testimonial[];
  variant?: 'grid' | 'carousel' | 'with-image';
}

export interface CTASectionProps {
  heading: string;
  subheading?: string;
  primaryCTA?: StorefrontCTA;
  secondaryCTA?: StorefrontCTA;
  backgroundClass?: string;
  variant?: 'simple-centered' | 'split-image' | 'with-image-tiles' | 'banner';
  image?: StorefrontImage;
}

export interface NewsletterBlockProps {
  heading: string;
  subheading?: string;
  placeholderText?: string;
  buttonText?: string;
  formAction?: string;
  variant?: 'centered' | 'split' | 'inline';
  privacyText?: string;
}
