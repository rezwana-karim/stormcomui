"use client";

import * as React from "react";
import { useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, Star, ChevronLeft, ChevronRight, ShoppingCart, Plus, Minus, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { useStoreUrl, useStoreCurrency } from "@/components/storefront/store-url-provider";
import { toast } from "sonner";

/* ─── Types ──────────────────────────────────────────────────── */

export interface QuickViewProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  description?: string | null;
  thumbnailUrl?: string | null;
  images: string; // JSON string
  category?: { name: string; slug: string } | null;
  brand?: { name: string } | null;
  isFeatured?: boolean;
  avgRating?: number | null;
  reviewCount?: number;
  variants?: {
    id: string;
    name: string;
    price: number;
    compareAtPrice?: number | null;
    stockQuantity: number;
    sku?: string | null;
  }[];
}

interface ProductQuickViewModalProps {
  product: QuickViewProduct;
  storeSlug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/* ─── Image Gallery ──────────────────────────────────────────── */

function ImageGallery({ images, productName }: { images: string[]; productName: string }) {
  const [current, setCurrent] = useState(0);

  const prev = useCallback(() => setCurrent((i) => (i === 0 ? images.length - 1 : i - 1)), [images.length]);
  const next = useCallback(() => setCurrent((i) => (i === images.length - 1 ? 0 : i + 1)), [images.length]);

  if (images.length === 0) {
    return (
      <div className="relative aspect-square bg-muted rounded-lg flex items-center justify-center">
        <span className="text-7xl opacity-20">🛍️</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Main Image */}
      <div className="relative aspect-square bg-muted rounded-lg overflow-hidden group">
        <Image
          src={images[current]}
          alt={`${productName} - Image ${current + 1}`}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 400px"
          unoptimized
          priority
        />
        {images.length > 1 && (
          <>
            <button
              onClick={prev}
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 backdrop-blur-sm rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-background"
              aria-label="Previous image"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={next}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 backdrop-blur-sm rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-background"
              aria-label="Next image"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrent(idx)}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    idx === current ? "w-6 bg-primary" : "w-1.5 bg-background/60 hover:bg-background/80",
                  )}
                  aria-label={`Go to image ${idx + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Thumbnail Strip */}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.slice(0, 5).map((src, idx) => (
            <button
              key={idx}
              onClick={() => setCurrent(idx)}
              className={cn(
                "relative h-14 w-14 shrink-0 rounded-md overflow-hidden border-2 transition-colors",
                idx === current ? "border-primary" : "border-transparent hover:border-muted-foreground/30",
              )}
            >
              <Image src={src} alt="" fill className="object-cover" sizes="56px" unoptimized />
            </button>
          ))}
          {images.length > 5 && (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">
              +{images.length - 5}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Star Rating ────────────────────────────────────────────── */

function StarRating({ rating, count }: { rating: number; count?: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              "h-4 w-4",
              star <= Math.round(rating)
                ? "fill-amber-400 text-amber-400"
                : "text-muted-foreground/20",
            )}
          />
        ))}
      </div>
      {count !== undefined && (
        <span className="text-sm text-muted-foreground">
          {rating.toFixed(1)} ({count} {count === 1 ? "review" : "reviews"})
        </span>
      )}
    </div>
  );
}

/* ─── Main Modal Component ───────────────────────────────────── */

export function ProductQuickViewModal({
  product,
  storeSlug: _storeSlug,
  open,
  onOpenChange,
}: ProductQuickViewModalProps) {
  const { storeUrl } = useStoreUrl();
  const { fmtPrice } = useStoreCurrency();
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  // Parse images
  const images = React.useMemo(() => {
    try {
      const parsed = JSON.parse(product.images);
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [];
    }
  }, [product.images]);

  // Determine active price
  const variant = product.variants?.find((v) => v.id === selectedVariant);
  const activePrice = variant?.price ?? product.price;
  const activeComparePrice = variant?.compareAtPrice ?? product.compareAtPrice;
  const isOnSale = activeComparePrice && activeComparePrice > activePrice;
  const discountPercent = isOnSale
    ? Math.round(((activeComparePrice - activePrice) / activeComparePrice) * 100)
    : 0;

  const inStock = variant ? variant.stockQuantity > 0 : true;

  const handleAddToCart = async () => {
    setIsAdding(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          variantId: selectedVariant || undefined,
          quantity,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to add to cart");
      }
      setJustAdded(true);
      toast.success(`Added ${quantity} × ${product.name} to cart`);
      setTimeout(() => setJustAdded(false), 2000);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add to cart");
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 gap-0 overflow-hidden max-h-[90vh]">
        <DialogTitle className="sr-only">Quick View: {product.name}</DialogTitle>

        <div className="grid grid-cols-1 md:grid-cols-2 overflow-y-auto max-h-[90vh]">
          {/* Left: Images */}
          <div className="p-5 bg-muted/30">
            <ImageGallery images={images} productName={product.name} />
          </div>

          {/* Right: Details */}
          <div className="p-5 lg:p-6 space-y-4 overflow-y-auto">
            {/* Category & Brand */}
            <div className="flex items-center gap-2 flex-wrap">
              {product.category && (
                <Badge variant="secondary" className="text-xs">
                  {product.category.name}
                </Badge>
              )}
              {product.brand && (
                <span className="text-xs text-muted-foreground">{product.brand.name}</span>
              )}
              {product.isFeatured && (
                <Badge className="bg-blue-500 hover:bg-blue-600 text-xs">Featured</Badge>
              )}
            </div>

            {/* Name */}
            <h2 className="text-xl font-bold leading-tight">{product.name}</h2>

            {/* Rating */}
            {product.avgRating != null && product.avgRating > 0 && (
              <StarRating rating={product.avgRating} count={product.reviewCount} />
            )}

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-bold text-primary">
                {fmtPrice(activePrice)}
              </span>
              {isOnSale && (
                <>
                  <span className="text-base text-muted-foreground line-through">
                    {fmtPrice(activeComparePrice)}
                  </span>
                  <Badge variant="destructive" className="text-xs">
                    {discountPercent}% OFF
                  </Badge>
                </>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-4">
                {product.description}
              </p>
            )}

            <Separator />

            {/* Variants */}
            {product.variants && product.variants.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Variant</label>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        setSelectedVariant(v.id === selectedVariant ? null : v.id);
                        setQuantity(1);
                      }}
                      disabled={v.stockQuantity <= 0}
                      className={cn(
                        "px-3 py-1.5 rounded-md border text-sm transition-all",
                        v.id === selectedVariant
                          ? "border-primary bg-primary/10 text-primary font-medium"
                          : v.stockQuantity <= 0
                            ? "border-muted text-muted-foreground/50 cursor-not-allowed line-through"
                            : "border-input hover:border-primary/50",
                      )}
                    >
                      {v.name}
                      {v.stockQuantity <= 0 && " (Sold out)"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + Add to Cart */}
            <div className="flex items-center gap-3 pt-2">
              <div className="flex items-center border rounded-md">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-r-none"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-3.5 w-3.5" />
                </Button>
                <span className="w-10 text-center text-sm font-medium tabular-nums">{quantity}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-l-none"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  disabled={quantity >= 99}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>

              <Button
                className="flex-1"
                size="default"
                onClick={handleAddToCart}
                disabled={!inStock || isAdding}
              >
                {isAdding ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding…
                  </>
                ) : justAdded ? (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Added!
                  </>
                ) : (
                  <>
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    {inStock ? "Add to Cart" : "Out of Stock"}
                  </>
                )}
              </Button>
            </div>

            {/* SKU */}
            {variant?.sku && (
              <p className="text-xs text-muted-foreground">SKU: {variant.sku}</p>
            )}

            {/* View Full Details Link */}
            <Link
              href={storeUrl(`/products/${product.slug}`)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline pt-2"
              onClick={() => onOpenChange(false)}
            >
              <Eye className="h-4 w-4" />
              View Full Details
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Quick View Trigger Button (overlay on product card) ──── */

export function QuickViewButton({
  onClick,
  className,
}: {
  onClick: (e: React.MouseEvent) => void;
  className?: string;
}) {
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick(e);
      }}
      className={cn(
        "absolute bottom-3 left-1/2 -translate-x-1/2 z-10",
        "flex items-center gap-1.5 px-3 py-1.5 rounded-full",
        "bg-background/90 backdrop-blur-sm shadow-md border",
        "text-xs font-medium",
        "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0",
        "transition-all duration-200",
        "hover:bg-primary hover:text-primary-foreground",
        className,
      )}
      aria-label="Quick view"
    >
      <Eye className="h-3.5 w-3.5" />
      Quick View
    </button>
  );
}
