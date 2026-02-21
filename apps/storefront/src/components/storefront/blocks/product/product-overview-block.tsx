"use client";
/**
 * Product Overview Block
 *
 * Ported from tailwind-css-prebuild-ui-themes ecommerce/product-overviews.
 * Three layout variants:
 *  – split-with-image     : left image gallery + right product details
 *  – with-image-grid      : image mosaic + product details below
 *  – with-tiered-images   : alternating large+small image grid + details
 *
 * All colours use CSS theme variables.
 */

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, Heart, Share2, ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import type { BlockProduct, StorefrontImage } from "../types";

// ── Star row ──────────────────────────────────────────────────────────
function StarRow({ value, count }: { value: number; count: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex gap-0.5" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(
              "size-4",
              i <= Math.round(value)
                ? "fill-yellow-400 text-yellow-400"
                : "fill-muted text-muted-foreground/30",
            )}
            aria-hidden="true"
          />
        ))}
      </span>
      <span className="text-sm text-muted-foreground">
        {count.toLocaleString()} reviews
      </span>
    </div>
  );
}

// ── Thumbnail strip ───────────────────────────────────────────────────
function ThumbnailStrip({
  images,
  activeIdx,
  onSelect,
}: {
  images: StorefrontImage[];
  activeIdx: number;
  onSelect: (idx: number) => void;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto py-1 scrollbar-hide">
      {images.map((img, idx) => (
        <button
          key={idx}
          type="button"
          onClick={() => onSelect(idx)}
          className={cn(
            "relative shrink-0 size-16 sm:size-20 rounded-lg overflow-hidden border-2 transition-colors",
            idx === activeIdx ? "border-primary" : "border-border hover:border-primary/40",
          )}
          aria-label={img.alt || `Image ${idx + 1}`}
        >
          <Image
            src={img.src}
            alt={img.alt}
            fill
            className="object-cover"
            unoptimized
          />
        </button>
      ))}
    </div>
  );
}

// ── Product details panel (shared across variants) ─────────────────────
interface ProductDetailsPanelProps {
  product: BlockProduct;
  onAddToCart?: (id: string, quantity: number) => void;
  onWishlist?: (id: string) => void;
}

function ProductDetailsPanel({
  product,
  onAddToCart,
  onWishlist,
}: ProductDetailsPanelProps) {
  const [qty, setQty] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);

  const handleWishlist = () => {
    setWishlisted((v) => !v);
    onWishlist?.(product.id);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Heading + badges */}
      <div>
        {(product.isNew || product.isBestSeller || product.isSale) && (
          <div className="flex flex-wrap gap-2 mb-3">
            {product.isNew && <Badge variant="secondary">New</Badge>}
            {product.isBestSeller && <Badge variant="secondary">Best Seller</Badge>}
            {product.isSale && <Badge className="bg-red-500 hover:bg-red-500 text-white">Sale</Badge>}
          </div>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {product.name}
        </h1>
      </div>

      {/* Ratings */}
      {product.rating && (
        <StarRow value={product.rating.value} count={product.rating.count} />
      )}

      {/* Pricing */}
      <div className="flex items-baseline gap-4">
        <span className="text-2xl font-semibold text-foreground">{product.price}</span>
        {product.compareAtPrice && (
          <span className="text-base text-muted-foreground line-through">
            {product.compareAtPrice}
          </span>
        )}
        {product.badge && (
          <Badge variant="destructive">{product.badge}</Badge>
        )}
      </div>

      {/* Description */}
      {product.description && (
        <p className="text-sm text-muted-foreground leading-relaxed">
          {product.description}
        </p>
      )}

      {/* Category */}
      {product.category && (
        <p className="text-sm text-muted-foreground">
          Category:{" "}
          <span className="font-medium text-foreground">{product.category}</span>
        </p>
      )}

      {/* Stock status */}
      {product.inStock === false ? (
        <p className="text-sm font-medium text-red-500">Out of stock</p>
      ) : (
        <p className="text-sm font-medium text-green-600">In stock – ready to ship</p>
      )}

      {/* Quantity */}
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium text-foreground" htmlFor="product-qty">
          Quantity
        </label>
        <div className="flex items-center gap-2 border border-border rounded-lg p-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            aria-label="Decrease quantity"
          >
            <Minus className="size-3" aria-hidden="true" />
          </Button>
          <span
            id="product-qty"
            className="w-8 text-center text-sm font-medium text-foreground"
            aria-live="polite"
          >
            {qty}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={() => setQty((q) => q + 1)}
            disabled={product.inStock === false}
            aria-label="Increase quantity"
          >
            <Plus className="size-3" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button
          className="flex-1"
          size="lg"
          disabled={product.inStock === false}
          onClick={() => onAddToCart?.(product.id, qty)}
        >
          {product.inStock === false ? "Out of Stock" : "Add to Cart"}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-12"
          onClick={handleWishlist}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart
            className={cn("size-5", wishlisted && "fill-red-500 text-red-500")}
            aria-hidden="true"
          />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-12"
          aria-label="Share product"
        >
          <Share2 className="size-5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

// ── Image gallery carousel ─────────────────────────────────────────────
function ImageGallery({ images }: { images: StorefrontImage[] }) {
  const [activeIdx, setActiveIdx] = useState(0);

  const prev = () => setActiveIdx((i) => (i - 1 + images.length) % images.length);
  const next = () => setActiveIdx((i) => (i + 1) % images.length);

  return (
    <div className="flex flex-col gap-4">
      {/* Main image */}
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-muted">
        <Image
          src={images[activeIdx].src}
          alt={images[activeIdx].alt}
          fill
          className="object-cover transition-opacity"
          unoptimized
          priority={activeIdx === 0}
        />
        {images.length > 1 && (
          <>
            <Button
              variant="secondary"
              size="icon"
              className="absolute left-3 top-1/2 -translate-y-1/2 size-8 rounded-full shadow"
              onClick={prev}
              aria-label="Previous image"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              className="absolute right-3 top-1/2 -translate-y-1/2 size-8 rounded-full shadow"
              onClick={next}
              aria-label="Next image"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <ThumbnailStrip
          images={images}
          activeIdx={activeIdx}
          onSelect={setActiveIdx}
        />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// SplitWithImageOverview
// ═══════════════════════════════════════════════════════════════════════

function SplitWithImageOverview({
  product,
  images,
  onAddToCart,
  onWishlist,
}: ProductOverviewBlockProps) {
  const allImages = images?.length ? images : [product.image];

  return (
    <section className="bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:grid lg:grid-cols-2 lg:gap-x-12 lg:px-8 lg:py-20">
        {/* Image gallery (left) */}
        <ImageGallery images={allImages} />

        {/* Product details (right) */}
        <div className="mt-10 lg:mt-0">
          <ProductDetailsPanel
            product={product}
            onAddToCart={onAddToCart}
            onWishlist={onWishlist}
          />
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// WithImageGridOverview
// ═══════════════════════════════════════════════════════════════════════

function WithImageGridOverview({
  product,
  images,
  onAddToCart,
  onWishlist,
}: ProductOverviewBlockProps) {
  const allImages = images?.length ? images : [product.image];
  const [main, ...extras] = allImages;

  return (
    <section className="bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        {/* Image mosaic */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 mb-12">
          <div className="col-span-2 sm:col-span-2 relative aspect-[4/3] rounded-2xl overflow-hidden bg-muted">
            <Image src={main.src} alt={main.alt} fill className="object-cover" unoptimized priority />
          </div>
          {extras.slice(0, 4).map((img, idx) => (
            <div key={idx} className="relative aspect-square rounded-xl overflow-hidden bg-muted">
              <Image src={img.src} alt={img.alt} fill className="object-cover" unoptimized />
            </div>
          ))}
        </div>

        {/* Details below */}
        <div className="max-w-2xl">
          <ProductDetailsPanel
            product={product}
            onAddToCart={onAddToCart}
            onWishlist={onWishlist}
          />
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// WithTabsOverview
// ═══════════════════════════════════════════════════════════════════════

function WithTabsOverview({
  product,
  images,
  onAddToCart,
  onWishlist,
  specs,
  shippingInfo,
}: ProductOverviewBlockProps) {
  const allImages = images?.length ? images : [product.image];

  return (
    <section className="bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:grid lg:grid-cols-2 lg:gap-x-12 lg:px-8 lg:py-20">
        <ImageGallery images={allImages} />

        <div className="mt-10 lg:mt-0 flex flex-col gap-8">
          <ProductDetailsPanel
            product={product}
            onAddToCart={onAddToCart}
            onWishlist={onWishlist}
          />

          {/* Extra info tabs */}
          <Tabs defaultValue="description">
            <TabsList className="w-full">
              <TabsTrigger value="description" className="flex-1">Description</TabsTrigger>
              {specs && <TabsTrigger value="specs" className="flex-1">Specs</TabsTrigger>}
              {shippingInfo && <TabsTrigger value="shipping" className="flex-1">Shipping</TabsTrigger>}
            </TabsList>
            <TabsContent value="description" className="mt-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {product.description ?? "No description available."}
              </p>
            </TabsContent>
            {specs && (
              <TabsContent value="specs" className="mt-4">
                <dl className="divide-y divide-border">
                  {specs.map((s) => (
                    <div key={s.label} className="flex justify-between py-2 text-sm">
                      <dt className="font-medium text-foreground">{s.label}</dt>
                      <dd className="text-muted-foreground">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </TabsContent>
            )}
            {shippingInfo && (
              <TabsContent value="shipping" className="mt-4">
                <p className="text-sm text-muted-foreground leading-relaxed">{shippingInfo}</p>
              </TabsContent>
            )}
          </Tabs>
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// ProductOverviewBlock – public API
// ═══════════════════════════════════════════════════════════════════════

export interface ProductOverviewBlockProps {
  product: BlockProduct;
  images?: StorefrontImage[];
  variant?: "split-with-image" | "with-image-grid" | "with-tabs";
  onAddToCart?: (productId: string, quantity: number) => void;
  onWishlist?: (productId: string) => void;
  specs?: Array<{ label: string; value: string }>;
  shippingInfo?: string;
}

/**
 * ProductOverviewBlock
 *
 * Full product detail page section with image gallery and purchase form.
 * @example
 * <ProductOverviewBlock
 *   variant="split-with-image"
 *   product={product}
 *   images={product.images}
 *   onAddToCart={(id, qty) => addToCart(id, qty)}
 * />
 */
export function ProductOverviewBlock(props: ProductOverviewBlockProps) {
  const { variant = "split-with-image" } = props;

  switch (variant) {
    case "with-image-grid":
      return <WithImageGridOverview {...props} />;
    case "with-tabs":
      return <WithTabsOverview {...props} />;
    case "split-with-image":
    default:
      return <SplitWithImageOverview {...props} />;
  }
}
