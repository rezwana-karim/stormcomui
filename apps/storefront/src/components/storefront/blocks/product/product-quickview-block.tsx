"use client";
/**
 * Product Quickview Block
 *
 * Ported from tailwind-css-prebuild-ui-themes ecommerce/product-quickviews.
 * Opens the product details in a modal (shadcn Dialog) without navigating
 * away from the current page.
 *
 * All colours use CSS theme variables.
 */

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, X, Heart, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { BlockProduct } from "../types";

// ── Star row (tiny) ───────────────────────────────────────────────────
function MiniStars({ value, count }: { value: number; count: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex gap-0.5" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(
              "size-3.5",
              i <= Math.round(value)
                ? "fill-yellow-400 text-yellow-400"
                : "fill-muted text-muted-foreground/30",
            )}
            aria-hidden="true"
          />
        ))}
      </span>
      <span className="text-xs text-muted-foreground">
        {count.toLocaleString()} reviews
      </span>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// ProductQuickviewBlock
// ═══════════════════════════════════════════════════════════════════════

export interface ProductQuickviewBlockProps {
  product: BlockProduct;
  open: boolean;
  onClose: () => void;
  onAddToCart?: (productId: string, quantity: number) => void;
}

/**
 * ProductQuickviewBlock
 *
 * Modal quickview dialog for a product. Designed to be triggered from
 * product card "Quick View" buttons.
 *
 * @example
 * <ProductQuickviewBlock
 *   product={product}
 *   open={quickviewOpen}
 *   onClose={() => setQuickviewOpen(false)}
 *   onAddToCart={(id, qty) => addToCart(id, qty)}
 * />
 */
export function ProductQuickviewBlock({
  product,
  open,
  onClose,
  onAddToCart,
}: ProductQuickviewBlockProps) {
  const [qty, setQty] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="max-w-2xl p-0 overflow-hidden"
        aria-describedby={undefined}
      >
        {/* Visually hidden title for screen readers */}
        <DialogTitle className="sr-only">{product.name}</DialogTitle>

        <div className="grid sm:grid-cols-2">
          {/* Image */}
          <div className="relative aspect-square bg-muted">
            <Image
              src={product.image.src}
              alt={product.image.alt}
              fill
              className="object-cover"
              unoptimized
              priority
            />
            {product.badge && (
              <Badge
                variant="destructive"
                className="absolute top-3 left-3"
              >
                {product.badge}
              </Badge>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col gap-5 p-6 overflow-y-auto max-h-[80vh]">
            {/* Header */}
            <div>
              {(product.isNew || product.isBestSeller) && (
                <div className="flex gap-2 mb-2">
                  {product.isNew && <Badge variant="secondary">New</Badge>}
                  {product.isBestSeller && <Badge variant="secondary">Best Seller</Badge>}
                </div>
              )}
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                {product.name}
              </h2>
              {product.category && (
                <p className="mt-1 text-xs text-muted-foreground">{product.category}</p>
              )}
            </div>

            {/* Rating */}
            {product.rating && (
              <MiniStars value={product.rating.value} count={product.rating.count} />
            )}

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-xl font-semibold text-foreground">{product.price}</span>
              {product.compareAtPrice && (
                <span className="text-sm text-muted-foreground line-through">
                  {product.compareAtPrice}
                </span>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-4">
                {product.description}
              </p>
            )}

            {/* Stock */}
            {product.inStock === false ? (
              <p className="text-sm font-medium text-red-500">Out of stock</p>
            ) : (
              <p className="text-sm font-medium text-green-600">In stock</p>
            )}

            {/* Quantity */}
            <div className="flex items-center gap-4">
              <label className="text-sm font-medium text-foreground" htmlFor="qv-qty">
                Qty
              </label>
              <div className="flex items-center gap-2 border border-border rounded-lg p-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  aria-label="Decrease quantity"
                >
                  <Minus className="size-3" aria-hidden="true" />
                </Button>
                <span id="qv-qty" className="w-6 text-center text-sm font-medium text-foreground" aria-live="polite">
                  {qty}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6"
                  onClick={() => setQty((q) => q + 1)}
                  disabled={product.inStock === false}
                  aria-label="Increase quantity"
                >
                  <Plus className="size-3" aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 mt-auto">
              <Button
                className="flex-1"
                disabled={product.inStock === false}
                onClick={() => {
                  onAddToCart?.(product.id, qty);
                  onClose();
                }}
              >
                {product.inStock === false ? "Out of Stock" : "Add to Cart"}
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-10"
                onClick={() => setWishlisted((v) => !v)}
                aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
              >
                <Heart
                  className={cn("size-4", wishlisted && "fill-red-500 text-red-500")}
                  aria-hidden="true"
                />
              </Button>
            </div>

            {/* View full details link */}
            <Link
              href={product.href}
              className="text-xs text-center text-primary hover:underline"
              onClick={onClose}
            >
              View full details →
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
