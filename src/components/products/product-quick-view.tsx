"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, ShoppingCart, Eye } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

/**
 * Product data for quick view
 */
export interface ProductQuickViewData {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  description?: string;
  image?: string;
  rating?: number;
  reviewCount?: number;
  inStock?: boolean;
  stockQuantity?: number;
  category?: string;
  brand?: string;
  sku?: string;
}

/**
 * ProductQuickView component props
 */
interface ProductQuickViewProps {
  /** Product data */
  product: ProductQuickViewData;
  /** Currency symbol */
  currency?: string;
  /** Store slug for links */
  storeSlug?: string;
  /** Callback when add to cart is clicked */
  onAddToCart?: (productId: string) => void;
  /** Trigger element */
  children: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
  /** Card alignment */
  align?: "start" | "center" | "end";
  /** Card side */
  side?: "top" | "right" | "bottom" | "left";
}

/**
 * Format price with currency
 */
function formatPrice(price: number, currency: string = "৳"): string {
  return `${currency}${price.toFixed(2)}`;
}

/**
 * Calculate discount percentage
 */
function calculateDiscount(price: number, compareAtPrice: number): number {
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

/**
 * ProductQuickView - Hover card for quick product information
 * 
 * Features:
 * - Shows product details on hover
 * - Add to cart button
 * - Link to full product page
 * - Stock status indicator
 * - Rating display
 * - Discount badge
 * 
 * @example
 * <ProductQuickView
 *   product={product}
 *   onAddToCart={(id) => addToCart(id)}
 * >
 *   <ProductCard product={product} />
 * </ProductQuickView>
 */
export function ProductQuickView({
  product,
  currency = "$",
  storeSlug = "",
  onAddToCart,
  children,
  className,
  align = "center",
  side = "right",
}: ProductQuickViewProps) {
  const productUrl = storeSlug 
    ? `/stores/${storeSlug}/products/${product.slug}` 
    : `/products/${product.slug}`;
  
  const hasDiscount =
    product.compareAtPrice && product.compareAtPrice > product.price;
  const discountPercent = hasDiscount
    ? calculateDiscount(product.price, product.compareAtPrice!)
    : 0;

  return (
    <HoverCard openDelay={300} closeDelay={100}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      
      <HoverCardContent
        className={cn("w-80", className)}
        align={align}
        side={side}
        sideOffset={8}
      >
        <div className="space-y-3">
          {/* Product Image */}
          <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
            {product.image ? (
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-cover"
                sizes="320px"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <ShoppingCart className="h-8 w-8 text-muted-foreground/50" />
              </div>
            )}
            
            {/* Discount Badge */}
            {hasDiscount && (
              <Badge
                variant="destructive"
                className="absolute left-2 top-2"
              >
                {discountPercent}% OFF
              </Badge>
            )}
            
            {/* Stock Badge */}
            {product.inStock === false && (
              <Badge
                variant="secondary"
                className="absolute right-2 top-2"
              >
                Out of Stock
              </Badge>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-2">
            {/* Category & Brand */}
            {(product.category || product.brand) && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {product.category && <span>{product.category}</span>}
                {product.category && product.brand && <span>•</span>}
                {product.brand && <span>{product.brand}</span>}
              </div>
            )}

            {/* Name */}
            <h4 className="line-clamp-2 font-semibold">{product.name}</h4>

            {/* Rating */}
            {product.rating !== undefined && (
              <div className="flex items-center gap-1.5">
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={cn(
                        "h-3.5 w-3.5",
                        star <= Math.round(product.rating!)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-muted-foreground/30"
                      )}
                    />
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">
                  ({product.reviewCount ?? 0})
                </span>
              </div>
            )}

            {/* Description */}
            {product.description && (
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {product.description}
              </p>
            )}

            {/* Price */}
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold">
                {formatPrice(product.price, currency)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-muted-foreground line-through">
                  {formatPrice(product.compareAtPrice!, currency)}
                </span>
              )}
            </div>

            {/* Stock Info */}
            {product.stockQuantity !== undefined && product.inStock && (
              <p className="text-xs text-muted-foreground">
                {product.stockQuantity <= 5 && product.stockQuantity > 0
                  ? `Only ${product.stockQuantity} left in stock`
                  : product.stockQuantity > 5
                  ? "In stock"
                  : "Out of stock"}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              className="flex-1"
              size="sm"
              onClick={() => onAddToCart?.(product.id)}
              disabled={product.inStock === false}
            >
              <ShoppingCart className="mr-2 h-4 w-4" />
              Add to Cart
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href={productUrl}>
                <Eye className="mr-2 h-4 w-4" />
                View
              </Link>
            </Button>
          </div>

          {/* SKU */}
          {product.sku && (
            <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
          )}
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}

export default ProductQuickView;
