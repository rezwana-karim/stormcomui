/**
 * Storefront UI Blocks – Barrel Export
 *
 * All pre-built, TypeScript-converted, theme-aware UI blocks.
 * Ported from tailwind-css-prebuild-ui-themes and refactored for:
 *  – Next.js 16 App Router (Server + Client components)
 *  – React 19
 *  – Tailwind CSS v4
 *  – shadcn/ui (Sheet, Dialog, NavigationMenu, Tabs, RadioGroup, etc.)
 *  – CSS custom property–driven theming (bg-primary, text-foreground…)
 *  – WCAG 2.2 AA accessibility
 *
 * Import individual blocks to keep bundle size minimal:
 * @example
 *   import { HeroBlock } from "@/components/storefront/blocks";
 *   import { ProductCardBlock } from "@/components/storefront/blocks";
 *
 * Or all at once for dev / Storybook:
 * @example
 *   import * as Blocks from "@/components/storefront/blocks";
 */

// ── Types & Interfaces ─────────────────────────────────────────────────
export type {
  // Common
  StorefrontImage,
  StorefrontCTA,
  StorefrontRating,
  // Product
  BlockProduct,
  ProductCardProps,
  ProductGridProps,
  // Category
  BlockCategory,
  CategoryPreviewProps,
  CategoryFiltersProps,
  FilterGroup,
  FilterOption,
  ActiveFilter,
  // Navigation
  NavCategory,
  NavSection,
  NavPage,
  StoreNavProps,
  // Hero
  HeroBlockProps,
  HeroVariant,
  // Cart
  CartItem,
  CartBlockProps,
  // Promo
  Incentive,
  IncentivesProps,
  PromoSectionProps,
  // Reviews
  Review,
  ReviewsSummary,
  ReviewsSectionProps,
  // Footer
  FooterColumn,
  SocialLink,
  FooterBlockProps,
  // Marketing
  Feature,
  FeaturesBlockProps,
  Testimonial,
  TestimonialsBlockProps,
  CTASectionProps,
  NewsletterBlockProps,
} from "./types";

// ── Hero ───────────────────────────────────────────────────────────────
export { HeroBlock } from "./hero/hero-block";

// ── Navigation ─────────────────────────────────────────────────────────
export { MegaNavBlock } from "./navigation/mega-nav-block";

// ── Category ───────────────────────────────────────────────────────────
export { CategoryPreviewBlock } from "./category/category-preview-block";
export { CategoryFiltersBar, FilterSidebar, FilterMobileDrawer, ActiveFiltersBar, SortDropdown } from "./category/category-filters-block";

// ── Product ────────────────────────────────────────────────────────────
export { ProductCardBlock } from "./product/product-card-block";
export { ProductOverviewBlock } from "./product/product-overview-block";
export type { ProductOverviewBlockProps } from "./product/product-overview-block";
export { ProductQuickviewBlock } from "./product/product-quickview-block";
export type { ProductQuickviewBlockProps } from "./product/product-quickview-block";

// ── Cart ───────────────────────────────────────────────────────────────
export { CartSlideoverBlock } from "./cart/cart-slideover-block";

// ── Promo & Incentives ─────────────────────────────────────────────────
export { IncentivesBlock, PromoSectionBlock } from "./promo/promo-blocks";

// ── Reviews ────────────────────────────────────────────────────────────
export { ReviewsSectionBlock } from "./reviews/reviews-section-block";

// ── Checkout ───────────────────────────────────────────────────────────
export { CheckoutFormBlock } from "./checkout/checkout-form-block";
export type {
  CheckoutFormBlockProps,
  CheckoutFormValues,
  ShippingOption as CheckoutShippingOption,
  PaymentMethod as CheckoutPaymentMethod,
} from "./checkout/checkout-form-block";

// ── Order ──────────────────────────────────────────────────────────────
export { OrderSummaryBlock } from "./order/order-summary-block";
export type {
  OrderSummaryBlockProps,
  OrderLine,
} from "./order/order-summary-block";

// ── Footer ─────────────────────────────────────────────────────────────
export { FooterBlock } from "./footer/footer-block";

// ── Marketing ─────────────────────────────────────────────────────────
export {
  FeaturesBlock,
  TestimonialsBlock,
  CTASectionBlock,
  NewsletterBlock,
  StatsBlock,
} from "./marketing/marketing-blocks";
export type { Stat, StatsBlockProps } from "./marketing/marketing-blocks";

// ── Block registry (for Theme Editor "Add Section" modal) ──────────────
/**
 * BLOCK_REGISTRY
 *
 * A flat list of all available storefront blocks, used to populate
 * the Theme Editor "Add Section" modal.
 *
 * Each entry has:
 * – id        : stable identifier (used in storefrontConfig.sections)
 * – category  : UI grouping in the modal
 * – name      : Display name
 * – variants  : Available layout variants for the block
 * – component : The React component to render
 */
export const BLOCK_REGISTRY = [
  {
    id: "hero",
    category: "Hero",
    name: "Hero Section",
    variants: ["centered", "split-left", "split-right", "image-tiles", "angled", "full-bleed"],
    description: "Full-width introductory banner with headline, CTAs, and image.",
    thumbnailEmoji: "🌅",
  },
  {
    id: "category-preview",
    category: "Navigation & Categories",
    name: "Category Preview",
    variants: ["three-column", "image-backgrounds", "split-images", "scrolling-cards"],
    description: "Showcase your product categories with images.",
    thumbnailEmoji: "🗂️",
  },
  {
    id: "mega-nav",
    category: "Navigation & Categories",
    name: "Mega Navigation",
    variants: ["default"],
    description: "Full-featured navigation with mega dropdown menus and mobile drawer.",
    thumbnailEmoji: "🧭",
  },
  {
    id: "product-card-grid",
    category: "Products",
    name: "Product Grid",
    variants: ["standard", "detailed", "overlay", "minimal", "horizontal", "tall-image"],
    description: "Responsive product card grid with add-to-cart and quick-view.",
    thumbnailEmoji: "🛍️",
  },
  {
    id: "product-overview",
    category: "Products",
    name: "Product Detail",
    variants: ["split-with-image", "with-image-grid", "with-tabs"],
    description: "Full product page section with image gallery, pricing, and purchase form.",
    thumbnailEmoji: "📦",
  },
  {
    id: "incentives",
    category: "Trust & Promotions",
    name: "Trust Incentives",
    variants: ["strip", "cards"],
    description: "Free shipping, easy returns, and secure payment trust signals.",
    thumbnailEmoji: "✅",
  },
  {
    id: "promo-section",
    category: "Trust & Promotions",
    name: "Promo Section",
    variants: ["centered", "with-image", "split-image"],
    description: "Promotional full-width section with headline, description and CTAs.",
    thumbnailEmoji: "🎯",
  },
  {
    id: "reviews",
    category: "Social Proof",
    name: "Reviews",
    variants: ["simple", "grid", "with-summary"],
    description: "Product or store review display with star ratings.",
    thumbnailEmoji: "⭐",
  },
  {
    id: "testimonials",
    category: "Social Proof",
    name: "Testimonials",
    variants: ["grid", "carousel", "with-image"],
    description: "Customer testimonials to build trust.",
    thumbnailEmoji: "💬",
  },
  {
    id: "features",
    category: "Content",
    name: "Features",
    variants: ["grid", "list", "offset"],
    description: "Highlight store or product features with icons.",
    thumbnailEmoji: "✨",
  },
  {
    id: "stats",
    category: "Content",
    name: "Stats",
    variants: ["default"],
    description: "Showcase key metrics and milestones.",
    thumbnailEmoji: "📊",
  },
  {
    id: "cta-section",
    category: "Content",
    name: "Call to Action",
    variants: ["simple-centered", "banner"],
    description: "Compelling call-to-action section to drive conversions.",
    thumbnailEmoji: "📣",
  },
  {
    id: "newsletter",
    category: "Content",
    name: "Newsletter",
    variants: ["centered", "split", "inline"],
    description: "Email newsletter sign-up form.",
    thumbnailEmoji: "📧",
  },
  {
    id: "footer",
    category: "Footer",
    name: "Footer",
    variants: ["four-column", "simple-centered", "with-newsletter", "dark"],
    description: "Store footer with navigation links, social media, and copyright.",
    thumbnailEmoji: "📄",
  },
] as const;

export type BlockId = (typeof BLOCK_REGISTRY)[number]["id"];
