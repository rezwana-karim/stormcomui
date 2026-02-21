"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Loader2, Star } from "lucide-react";
import { PriceDisplay } from "./price-display";
import { DiscountType } from "@prisma/client";
import { useStoreUrl } from "@/components/storefront/store-url-provider";
import {
  ProductQuickViewModal,
  QuickViewButton,
  type QuickViewProduct,
} from "./product-quick-view-modal";
import type { ProductCardStyle } from "@/lib/storefront/types";

// ─── Props ─────────────────────────────────────────────────────────────────────

interface ProductCardProps {
  product: {
    id?: string;
    name: string;
    slug: string;
    price: number;
    compareAtPrice?: number | null;
    description?: string | null;
    shortDescription?: string | null;
    thumbnailUrl?: string | null;
    images: string;
    discountType?: DiscountType | null;
    discountValue?: number | null;
    discountStartDate?: Date | null;
    discountEndDate?: Date | null;
    category?: { name: string; slug: string } | null;
    brand?: { name: string } | null;
    isFeatured?: boolean;
    variants?: { id: string; name: string; price: number; compareAtPrice?: number | null; stockQuantity: number }[];
  };
  storeSlug: string;
  className?: string;
  /** Card visual style variant */
  cardStyle?: ProductCardStyle;
  /** Disable quick-view overlay */
  disableQuickView?: boolean;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function useProductCardData(product: ProductCardProps["product"]) {
  const images = (() => {
    try {
      const parsed = JSON.parse(product.images);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const imageUrl = product.thumbnailUrl || images[0] || null;
  const isOnSale = product.compareAtPrice != null && product.compareAtPrice > product.price;

  const quickViewProduct: QuickViewProduct = {
    id: product.id ?? product.slug,
    name: product.name,
    slug: product.slug,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    description: product.description || product.shortDescription,
    thumbnailUrl: product.thumbnailUrl,
    images: product.images,
    category: product.category,
    isFeatured: product.isFeatured,
  };

  return { images, imageUrl, isOnSale, quickViewProduct };
}

// ─── Image Component (shared) ──────────────────────────────────────────────────

function ProductImage({
  src,
  alt,
  loaded,
  onLoad,
  className,
}: {
  src: string | null;
  alt: string;
  loaded: boolean;
  onLoad: () => void;
  className?: string;
}) {
  if (!src) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-muted to-muted/50">
        <span className="text-6xl opacity-30">🛍️</span>
      </div>
    );
  }
  return (
    <>
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/50 backdrop-blur-sm z-[1]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground/60" />
        </div>
      )}
      <Image
        src={src}
        alt={alt}
        fill
        className={cn("object-cover transition-all duration-500", loaded ? "opacity-100" : "opacity-0", className)}
        onLoad={onLoad}
        unoptimized
        sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
      />
    </>
  );
}

// ─── Sale / Featured Badges ────────────────────────────────────────────────────

function ProductBadges({
  isOnSale,
  isFeatured,
  className,
}: {
  isOnSale: boolean;
  isFeatured?: boolean;
  className?: string;
}) {
  if (!isOnSale && !isFeatured) return null;
  return (
    <div className={cn("absolute z-[2] flex flex-col gap-1.5", className ?? "top-2 left-2")}>
      {isOnSale && (
        <Badge variant="destructive" className="shadow-md">
          Sale
        </Badge>
      )}
      {isFeatured && (
        <Badge className="bg-blue-500 hover:bg-blue-600 shadow-md">Featured</Badge>
      )}
    </div>
  );
}

// ─── Internal types ────────────────────────────────────────────────────────────

interface CardVariantProps {
  product: ProductCardProps["product"];
  imageUrl: string | null;
  isOnSale: boolean;
  disableQuickView?: boolean;
  storeUrl: (path: string) => string;
  className?: string;
  imageLoaded: boolean;
  setImageLoaded: (v: boolean) => void;
  onQuickView: () => void;
}

// ─── Standard Style ────────────────────────────────────────────────────────────

function StandardCard({
  product,
  imageUrl,
  isOnSale,
  disableQuickView,
  className,
  imageLoaded,
  setImageLoaded,
  onQuickView,
}: CardVariantProps) {
  return (
    <Card
      className={cn(
        "group overflow-hidden border-2 border-transparent hover:border-primary transition-all duration-300 hover:shadow-lg",
        className
      )}
    >
      <CardContent className="p-0">
        <div className="relative aspect-square bg-muted overflow-hidden">
          <ProductImage src={imageUrl} alt={product.name} loaded={imageLoaded} onLoad={() => setImageLoaded(true)} className="group-hover:scale-110" />
          <ProductBadges isOnSale={isOnSale} isFeatured={product.isFeatured} />
          {!disableQuickView && <QuickViewButton onClick={onQuickView} />}
        </div>
        <div className="p-4 space-y-2">
          {product.category && (
            <p className="text-xs text-muted-foreground uppercase tracking-wide">{product.category.name}</p>
          )}
          <h3 className="font-semibold line-clamp-2 group-hover:text-primary transition-colors min-h-10">
            {product.name}
          </h3>
          <PriceDisplay
            price={product.price}
            compareAtPrice={product.compareAtPrice}
            discount={{
              discountType: product.discountType || DiscountType.NONE,
              discountValue: product.discountValue ?? null,
              discountStartDate: product.discountStartDate ?? null,
              discountEndDate: product.discountEndDate ?? null,
            }}
            size="md"
            className="pt-1"
          />
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Overlay Style ─────────────────────────────────────────────────────────────

function OverlayCard({
  product,
  imageUrl,
  isOnSale,
  disableQuickView,
  className,
  imageLoaded,
  setImageLoaded,
  onQuickView,
}: CardVariantProps) {
  return (
    <Card
      className={cn(
        "group relative overflow-hidden border-0 rounded-xl hover:shadow-2xl transition-all duration-500",
        className
      )}
    >
      <CardContent className="p-0">
        <div className="relative aspect-[3/4] bg-muted overflow-hidden">
          <ProductImage src={imageUrl} alt={product.name} loaded={imageLoaded} onLoad={() => setImageLoaded(true)} className="group-hover:scale-105" />
          <ProductBadges isOnSale={isOnSale} isFeatured={product.isFeatured} className="top-3 left-3" />
          {!disableQuickView && <QuickViewButton onClick={onQuickView} />}

          {/* Overlay gradient with product info */}
          <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute bottom-0 left-0 right-0 p-4 text-white z-[2]">
            {product.category && (
              <p className="text-xs text-white/70 uppercase tracking-wide mb-1">{product.category.name}</p>
            )}
            <h3 className="font-bold text-lg line-clamp-2 mb-2 drop-shadow-sm">{product.name}</h3>
            <PriceDisplay
              price={product.price}
              compareAtPrice={product.compareAtPrice}
              discount={{
                discountType: product.discountType || DiscountType.NONE,
                discountValue: product.discountValue ?? null,
                discountStartDate: product.discountStartDate ?? null,
                discountEndDate: product.discountEndDate ?? null,
              }}
              size="md"
              className="[&_*]:text-white [&_*]:!text-white"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Minimal Style ─────────────────────────────────────────────────────────────

function MinimalCard({
  product,
  imageUrl,
  isOnSale,
  disableQuickView,
  className,
  imageLoaded,
  setImageLoaded,
  onQuickView,
}: CardVariantProps) {
  return (
    <div className={cn("group space-y-3 cursor-pointer", className)}>
      <div className="relative aspect-square bg-muted rounded-lg overflow-hidden">
        <ProductImage src={imageUrl} alt={product.name} loaded={imageLoaded} onLoad={() => setImageLoaded(true)} className="group-hover:scale-105" />
        <ProductBadges isOnSale={isOnSale} isFeatured={product.isFeatured} className="top-2 left-2" />
        {!disableQuickView && <QuickViewButton onClick={onQuickView} />}
      </div>
      <div className="space-y-1">
        <h3 className="text-sm font-medium line-clamp-1 group-hover:text-primary transition-colors">
          {product.name}
        </h3>
        <PriceDisplay
          price={product.price}
          compareAtPrice={product.compareAtPrice}
          discount={{
            discountType: product.discountType || DiscountType.NONE,
            discountValue: product.discountValue ?? null,
            discountStartDate: product.discountStartDate ?? null,
            discountEndDate: product.discountEndDate ?? null,
          }}
          size="sm"
        />
      </div>
    </div>
  );
}

// ─── Detailed Style ────────────────────────────────────────────────────────────

function DetailedCard({
  product,
  imageUrl,
  isOnSale,
  disableQuickView,
  className,
  imageLoaded,
  setImageLoaded,
  onQuickView,
}: CardVariantProps) {
  return (
    <Card className={cn("group overflow-hidden hover:shadow-xl transition-all duration-300", className)}>
      <CardContent className="p-0">
        <div className="relative aspect-[4/3] bg-muted overflow-hidden">
          <ProductImage src={imageUrl} alt={product.name} loaded={imageLoaded} onLoad={() => setImageLoaded(true)} className="group-hover:scale-105" />
          <ProductBadges isOnSale={isOnSale} isFeatured={product.isFeatured} />
          {!disableQuickView && <QuickViewButton onClick={onQuickView} />}
        </div>
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {product.category && <span className="uppercase tracking-wide">{product.category.name}</span>}
            {product.category && product.brand && <span>·</span>}
            {product.brand && <span>{product.brand.name}</span>}
          </div>
          <h3 className="font-semibold text-base line-clamp-2 group-hover:text-primary transition-colors">
            {product.name}
          </h3>
          {(product.shortDescription || product.description) && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {product.shortDescription || product.description}
            </p>
          )}
          <div className="flex items-center justify-between pt-1">
            <PriceDisplay
              price={product.price}
              compareAtPrice={product.compareAtPrice}
              discount={{
                discountType: product.discountType || DiscountType.NONE,
                discountValue: product.discountValue ?? null,
                discountStartDate: product.discountStartDate ?? null,
                discountEndDate: product.discountEndDate ?? null,
              }}
              size="md"
            />
            <div className="flex items-center gap-0.5 text-yellow-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-current" />
              ))}
            </div>
          </div>
          {product.variants && product.variants.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {product.variants.length} variant{product.variants.length !== 1 ? "s" : ""} available
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main export ───────────────────────────────────────────────────────────────

/**
 * Product card with 4 visual style variants:
 * - `standard` (default): Classic card with image + info below
 * - `overlay`: Full-image card with text overlay gradient
 * - `minimal`: Clean, borderless, compact design
 * - `detailed`: Expanded card with description, brand, rating, variants
 */
export function ProductCard({
  product,
  storeSlug,
  className,
  cardStyle = "standard",
  disableQuickView,
}: ProductCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const { storeUrl } = useStoreUrl();
  const { imageUrl, isOnSale, quickViewProduct } = useProductCardData(product);

  const variantProps: CardVariantProps = {
    product,
    imageUrl,
    isOnSale,
    disableQuickView,
    storeUrl,
    className,
    imageLoaded,
    setImageLoaded,
    onQuickView: () => setQuickViewOpen(true),
  };

  const CardComponent = {
    standard: StandardCard,
    overlay: OverlayCard,
    minimal: MinimalCard,
    detailed: DetailedCard,
  }[cardStyle];

  return (
    <>
      <Link href={storeUrl(`/products/${product.slug}`)}>
        <CardComponent {...variantProps} />
      </Link>

      {!disableQuickView && (
        <ProductQuickViewModal
          product={quickViewProduct}
          storeSlug={storeSlug}
          open={quickViewOpen}
          onOpenChange={setQuickViewOpen}
        />
      )}
    </>
  );
}
