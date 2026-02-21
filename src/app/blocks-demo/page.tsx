"use client";

/**
 * @file Storefront UI Blocks Demo Page
 * A visual showcase of all new storefront UI blocks for QA/testing.
 * Route: /blocks-demo
 * 
 * NOTE: Dev/testing only – not included in navigation menus.
 */

import React, { useState } from "react";
import { HeroBlock } from "@/components/storefront/blocks/hero/hero-block";
import { CategoryPreviewBlock } from "@/components/storefront/blocks/category/category-preview-block";
import { CategoryFiltersBar } from "@/components/storefront/blocks/category/category-filters-block";
import { ProductGridBlock } from "@/components/storefront/blocks/product/product-card-block";
import { ReviewsSectionBlock } from "@/components/storefront/blocks/reviews/reviews-section-block";
import { FooterBlock } from "@/components/storefront/blocks/footer/footer-block";
import {
  FeaturesBlock,
  CTASectionBlock,
  NewsletterBlock,
  StatsBlock,
} from "@/components/storefront/blocks/marketing/marketing-blocks";
import { PromoSectionBlock, IncentivesBlock } from "@/components/storefront/blocks/promo/promo-blocks";

// ─── Sample Data ─────────────────────────────────────────────────────────────

const SAMPLE_PRODUCTS = Array.from({ length: 8 }, (_, i) => ({
  id: `prod-${i + 1}`,
  name: `Product ${i + 1}`,
  href: `/products/product-${i + 1}`,
  price: `$${(29.99 + i * 10).toFixed(2)}`,
  compareAtPrice: i % 2 === 0 ? `$${(49.99 + i * 10).toFixed(2)}` : undefined,
  image: { src: `https://picsum.photos/seed/${100 + i}/400/530`, alt: `Product ${i + 1}` },
  badge: i === 0 ? "New" : i === 1 ? "Best Seller" : undefined,
  rating: { value: 4.2 + (i % 3) * 0.2, count: 42 + i * 7 },
  isNew: i < 2,
  isSale: i % 2 === 0,
  inStock: i !== 5,
}));

const SAMPLE_CATEGORIES = [
  { id: "1", name: "Electronics", href: "/categories/electronics", productCount: 245, image: { src: "https://picsum.photos/seed/201/600/400", alt: "Electronics" } },
  { id: "2", name: "Fashion", href: "/categories/fashion", productCount: 189, image: { src: "https://picsum.photos/seed/202/600/400", alt: "Fashion" } },
  { id: "3", name: "Home & Living", href: "/categories/home", productCount: 134, image: { src: "https://picsum.photos/seed/203/600/400", alt: "Home & Living" } },
  { id: "4", name: "Sports", href: "/categories/sports", productCount: 98, image: { src: "https://picsum.photos/seed/204/600/400", alt: "Sports" } },
];

const SAMPLE_REVIEWS = [
  { id: "1", author: "Alex Johnson", rating: 5, date: "2024-01-15", title: "Absolutely love it!", content: "This product exceeded all my expectations. The quality is outstanding and shipping was fast.", verified: true },
  { id: "2", author: "Sarah M.", rating: 4, date: "2024-01-10", title: "Great value for money", content: "Really happy with this purchase. Would definitely recommend to friends and family.", verified: true },
  { id: "3", author: "Mike T.", rating: 5, date: "2024-01-08", title: "Perfect!", content: "Exactly as described. Beautiful quality and great customer service throughout the process.", verified: false },
  { id: "4", author: "Emma R.", rating: 3, date: "2024-01-05", title: "Good but not perfect", content: "The product is good overall but I had minor issues with the sizing.", verified: true },
  { id: "5", author: "Chris L.", rating: 5, date: "2024-01-03", title: "Top quality", content: "Premium quality, fast delivery. Will buy again without hesitation.", verified: true },
  { id: "6", author: "Diana W.", rating: 4, date: "2023-12-28", title: "Very satisfied", content: "Lovely product, great packaging and arrived on time. Very pleased with my purchase.", verified: true },
];

const FILTER_GROUPS = [
  { id: "size", name: "Size", type: "checkbox" as const, options: [{ value: "xs", label: "XS", count: 12 }, { value: "s", label: "S", count: 24 }, { value: "m", label: "M", count: 36 }, { value: "l", label: "L", count: 28 }, { value: "xl", label: "XL", count: 16 }] },
  { id: "color", name: "Color", type: "color" as const, options: [{ value: "black", label: "Black", count: 45 }, { value: "white", label: "White", count: 32 }, { value: "red", label: "Red", count: 18 }, { value: "blue", label: "Blue", count: 27 }] },
  { id: "price", name: "Price Range", type: "checkbox" as const, options: [{ value: "0-50", label: "Under $50", count: 54 }, { value: "50-100", label: "$50 – $100", count: 38 }, { value: "100-200", label: "$100 – $200", count: 22 }, { value: "200+", label: "$200+", count: 10 }] },
];

// ─── Section Divider ─────────────────────────────────────────────────────────

function SectionHeading({ title, id }: { title: string; id?: string }) {
  return (
    <div id={id} className="border-b-2 border-dashed border-blue-200 bg-blue-50 px-8 py-4">
      <h2 className="font-mono text-sm font-semibold text-blue-700 uppercase tracking-widest">
        📦 Block Demo: {title}
      </h2>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function BlocksDemoPage() {
  const [heroVariant, setHeroVariant] = useState<"centered" | "split-left" | "split-right" | "full-bleed">("centered");
  const [categoryVariant, setCategoryVariant] = useState<"three-column" | "image-backgrounds" | "split-images">("three-column");
  const [productVariant, setProductVariant] = useState<"standard" | "overlay" | "minimal" | "detailed">("standard");
  const [reviewVariant, setReviewVariant] = useState<"simple" | "grid" | "with-summary">("with-summary");

  return (
    <div className="min-h-screen bg-background">
      {/* Demo Header */}
      <div className="sticky top-0 z-50 bg-slate-900 text-white px-6 py-3 flex items-center gap-4 flex-wrap shadow-xl">
        <span className="font-bold text-sm text-yellow-400">🎨 StormCom UI Blocks Demo</span>
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <span className="text-slate-400">Hero:</span>
          {(["centered", "split-left", "split-right", "full-bleed"] as const).map(v => (
            <button key={v} onClick={() => setHeroVariant(v)}
              className={`px-2 py-0.5 rounded ${heroVariant === v ? "bg-blue-500 text-white" : "text-slate-300 hover:text-white"}`}>{v}</button>
          ))}
          <span className="text-slate-400 ml-2">Cat:</span>
          {(["three-column", "image-backgrounds", "split-images"] as const).map(v => (
            <button key={v} onClick={() => setCategoryVariant(v)}
              className={`px-2 py-0.5 rounded ${categoryVariant === v ? "bg-emerald-500 text-white" : "text-slate-300 hover:text-white"}`}>{v}</button>
          ))}
          <span className="text-slate-400 ml-2">Products:</span>
          {(["standard", "overlay", "minimal", "detailed"] as const).map(v => (
            <button key={v} onClick={() => setProductVariant(v)}
              className={`px-2 py-0.5 rounded ${productVariant === v ? "bg-purple-500 text-white" : "text-slate-300 hover:text-white"}`}>{v}</button>
          ))}
          <span className="text-slate-400 ml-2">Reviews:</span>
          {(["simple", "grid", "with-summary"] as const).map(v => (
            <button key={v} onClick={() => setReviewVariant(v)}
              className={`px-2 py-0.5 rounded ${reviewVariant === v ? "bg-orange-500 text-white" : "text-slate-300 hover:text-white"}`}>{v}</button>
          ))}
        </div>
      </div>

      {/* ── 1. Hero Block ──────────────────────────────────────────────────── */}
      <SectionHeading title="Hero Block" id="hero" />
      <HeroBlock
        variant={heroVariant}
        heading="Shop the Latest Collection"
        subheading="Discover curated styles, handpicked for you. Free shipping on orders over $50."
        primaryCTA={{ text: "Shop Now", href: "#" }}
        secondaryCTA={{ text: "View Lookbook", href: "#" }}
        image={{ src: "https://picsum.photos/seed/hero1/1400/800", alt: "Hero banner" }}
      />

      {/* ── 2. Incentives Strip ────────────────────────────────────────────── */}
      <SectionHeading title="Incentives Block (strip)" />
      <IncentivesBlock variant="strip" incentives={[
        { name: "Free Shipping", icon: "shipping", description: "On orders over $50" },
        { name: "30-Day Returns", icon: "exchange", description: "Hassle-free policy" },
        { name: "Secure Checkout", icon: "lock", description: "256-bit SSL encryption" },
        { name: "24/7 Support", icon: "support", description: "We're always here" },
      ]} />

      {/* ── 3. Category Preview ────────────────────────────────────────────── */}
      <SectionHeading title="Category Preview Block" />
      <CategoryPreviewBlock
        variant={categoryVariant}
        heading="Shop by Category"
        categories={SAMPLE_CATEGORIES}
      />

      {/* ── 4. Promo Section ──────────────────────────────────────────────── */}
      <SectionHeading title="Promo Section Block (split-image)" />
      <PromoSectionBlock
        variant="split-image"
        heading="Summer Sale — Up to 60% Off"
        description="Limited time deals on thousands of items. Don't miss out on the biggest sale of the season."
        primaryCTA={{ text: "Shop the Sale", href: "#" }}
        backgroundImage="https://picsum.photos/seed/promo1/800/600"
        overlayOpacity={30}
      />

      {/* ── 5. Features Block ──────────────────────────────────────────────── */}
      <SectionHeading title="Features Block" />
      <FeaturesBlock
        variant="grid"
        heading="Why Shop with Us?"
        features={[
          { name: "Buyer Protection", icon: "Shield", description: "Shop with confidence knowing your purchase is protected." },
          { name: "Fast Delivery", icon: "Truck", description: "Same-day dispatch on orders placed before 2pm." },
          { name: "Top Rated Products", icon: "Star", description: "Every product is hand-reviewed for quality assurance." },
          { name: "Easy Returns", icon: "RefreshCw", description: "Changed your mind? No problem, returns are on us." },
          { name: "Gift Wrapping", icon: "Gift", description: "Make any purchase special with our gift wrapping service." },
          { name: "Expert Support", icon: "Headphones", description: "Our team of specialists is ready to help anytime." },
        ]}
      />

      {/* ── 6. Stats Block ──────────────────────────────────────────────────── */}
      <SectionHeading title="Stats Block" />
      <StatsBlock
        heading="Trusted by Thousands"
        subheading="Join our growing community of happy shoppers"
        stats={[
          { label: "Happy Customers", value: "50,000+" },
          { label: "Products Available", value: "12,000+" },
          { label: "Countries Served", value: "45" },
          { label: "5-Star Reviews", value: "98%" },
        ]}
      />

      {/* ── 7. Category Filters ────────────────────────────────────────────── */}
      <SectionHeading title="Category Filters Bar" />
      <div className="bg-white border-b px-4 py-3">
        <CategoryFiltersBar
          resultCount={124}
          filters={FILTER_GROUPS}
          activeFilters={[]}
          sortOptions={[
            { value: "newest", label: "Newest First" },
            { value: "price-asc", label: "Price: Low to High" },
            { value: "price-desc", label: "Price: High to Low" },
            { value: "bestselling", label: "Best Selling" },
          ]}
          currentSort="newest"
        />
      </div>

      {/* ── 8. Product Grid ─────────────────────────────────────────────────── */}
      <SectionHeading title="Product Grid" />
      <div className="bg-white px-4 py-8">
        <ProductGridBlock
          products={SAMPLE_PRODUCTS}
          variant={productVariant}
          columns={4}
        />
      </div>

      {/* ── 9. Reviews Section ─────────────────────────────────────────────── */}
      <SectionHeading title="Reviews Section" />
      <ReviewsSectionBlock
        variant={reviewVariant}
        reviews={SAMPLE_REVIEWS}
        summary={{ average: 4.4, total: 156, breakdown: [89, 43, 15, 6, 3] }}
        heading="What Our Customers Say"
      />

      {/* ── 10. CTA Section ─────────────────────────────────────────────────── */}
      <SectionHeading title="CTA Section Block" />
      <CTASectionBlock
        variant="banner"
        heading="Ready to Start Shopping?"
        subheading="Join over 50,000 happy customers and discover amazing products every day."
        primaryCTA={{ text: "Get Started", href: "/signup" }}
        secondaryCTA={{ text: "Browse Products", href: "#" }}
      />

      {/* ── 11. Newsletter Block ───────────────────────────────────────────── */}
      <SectionHeading title="Newsletter Block" />
      <NewsletterBlock
        variant="inline"
        heading="Stay in the Loop"
        subheading="Get the latest deals, new arrivals and exclusive offers delivered to your inbox."
        placeholderText="Enter your email address"
        buttonText="Subscribe"
      />

      {/* ── 12. Incentives Cards ───────────────────────────────────────────── */}
      <SectionHeading title="Incentives Block (cards)" />
      <IncentivesBlock variant="cards" incentives={[
        { name: "Free Shipping", icon: "shipping", description: "Free shipping on all orders over $50. We deliver to your door." },
        { name: "Easy Returns", icon: "exchange", description: "Return anything within 30 days with free collection service." },
        { name: "Secure Payment", icon: "lock", description: "Your payment information is always kept safe and encrypted." },
        { name: "Premium Support", icon: "support", description: "Real people available 7 days a week to help with any questions." },
      ]} />

      {/* ── 13. Footer Block ─────────────────────────────────────────────────── */}
      <SectionHeading title="Footer Block" />
      <FooterBlock
        variant="four-column"
        storeName="StormCom Store"
        tagline="Your go-to destination for quality products at unbeatable prices."
        columns={[
          { title: "Shop", links: [{ name: "New Arrivals", href: "#" }, { name: "Best Sellers", href: "#" }, { name: "Sale", href: "#" }, { name: "Brands", href: "#" }] },
          { title: "Customer Care", links: [{ name: "Contact Us", href: "#" }, { name: "FAQ", href: "#" }, { name: "Returns", href: "#" }, { name: "Track Order", href: "#" }] },
          { title: "Company", links: [{ name: "About Us", href: "#" }, { name: "Blog", href: "#" }, { name: "Careers", href: "#" }, { name: "Press", href: "#" }] },
        ]}
        socialLinks={[
          { platform: "facebook", href: "#" },
          { platform: "instagram", href: "#" },
          { platform: "twitter", href: "#" },
          { platform: "youtube", href: "#" },
        ]}
        newsletterHeading="Stay connected"
      />
    </div>
  );
}
