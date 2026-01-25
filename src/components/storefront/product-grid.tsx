"use client";

import { getProductImageUrl } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Heart, Eye, Star, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { ProductCardStyle } from "@/lib/storefront/types";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  thumbnailUrl: string | null;
  images: string;
  category?: {
    name: string;
    slug: string;
  } | null;
}

interface ProductGridProps {
  products: Product[];
  storeSlug: string;
  showCategory?: boolean;
  cardStyle?: ProductCardStyle;
  columns?: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
}

/**
 * Modern Product Card Component with enhanced UX
 */
function ProductCard({ product, storeSlug, showCategory }: { 
  product: Product; 
  storeSlug: string; 
  showCategory: boolean 
}) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  
  const imageUrl = getProductImageUrl(product.thumbnailUrl, product.images);
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100)
    : 0;

  return (
    <article className="group relative bg-card rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 border border-transparent hover:border-primary/20">
      {/* Image Container with 4:5 aspect ratio */}
      <div className="relative aspect-4/5 bg-muted overflow-hidden">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-700 group-hover:scale-110"
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-muted via-muted/80 to-muted">
            <span className="text-6xl opacity-40">🛍️</span>
          </div>
        )}
        
        {/* Gradient Overlay on Hover */}
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-4">
          <div className="flex gap-2">
            <HoverCard openDelay={200}>
              <HoverCardTrigger asChild>
                <Link
                  href={`/store/${storeSlug}/products/${product.slug}`}
                  className="flex-1"
                >
                  <Button 
                    size="sm"
                    className="w-full bg-white/95 backdrop-blur-sm text-neutral-900 hover:bg-white transition-colors font-semibold shadow-lg"
                  >
                    <Eye size={16} className="mr-2" />
                    Quick View
                  </Button>
                </Link>
              </HoverCardTrigger>
              <HoverCardContent className="w-80" side="top">
                <div className="space-y-2">
                  <h4 className="font-semibold">{product.name}</h4>
                  {showCategory && product.category && (
                    <p className="text-sm text-muted-foreground">
                      Category: {product.category.name}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold">${product.price.toFixed(2)}</span>
                    {hasDiscount && (
                      <Badge variant="destructive" className="text-xs">
                        {discountPercent}% OFF
                      </Badge>
                    )}
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          </div>
        </div>
        
        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {hasDiscount && (
            <Badge className="bg-linear-to-r from-red-600 to-rose-600 text-white shadow-lg border-none font-bold">
              {discountPercent}% OFF
            </Badge>
          )}
          {/* Could add NEW badge or other indicators here */}
        </div>
        
        {/* Wishlist Button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            setIsWishlisted(!isWishlisted);
          }}
          className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm hover:bg-white p-2.5 rounded-full transition-all duration-300 hover:scale-110 shadow-lg"
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart
            size={18}
            className={cn(
              "transition-all duration-300",
              isWishlisted ? "fill-red-500 stroke-red-500" : "stroke-neutral-900"
            )}
          />
        </button>
      </div>
      
      {/* Product Info */}
      <Link href={`/store/${storeSlug}/products/${product.slug}`}>
        <div className="p-5 space-y-3">
          {/* Category Tag */}
          {showCategory && product.category && (
            <Badge variant="secondary" className="text-xs font-medium uppercase tracking-wide">
              {product.category.name}
            </Badge>
          )}
          
          {/* Product Name */}
          <h3 className="font-semibold text-base leading-tight line-clamp-2 group-hover:text-primary transition-colors min-h-10">
            {product.name}
          </h3>
          
          {/* Price Section */}
          <div className="flex items-center gap-2 pt-1">
            <span className="text-2xl font-bold text-foreground">
              ${product.price.toFixed(2)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-muted-foreground line-through">
                ${product.compareAtPrice!.toFixed(2)}
              </span>
            )}
          </div>
          
          {/* Mock Rating */}
          <div className="flex items-center gap-2 pt-1">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={14}
                  className={star <= 4 ? "fill-yellow-400 stroke-yellow-400" : "stroke-muted-foreground"}
                />
              ))}
            </div>
            <span className="text-xs text-muted-foreground">(4.0)</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

/**
 * Minimal Product Card Component
 * 
 * Clean, uncluttered design inspired by Aura Style Co template.
 * Features: 3/4 aspect ratio, subtle hover effects, clean typography.
 */
function MinimalProductCard({ product, storeSlug, showCategory }: { 
  product: Product; 
  storeSlug: string; 
  showCategory: boolean 
}) {
  const imageUrl = getProductImageUrl(product.thumbnailUrl, product.images);
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;

  return (
    <Link
      href={`/store/${storeSlug}/products/${product.slug}`}
      className="group block overflow-hidden"
    >
      {/* Image Container with 3:4 aspect ratio */}
      <div className="relative aspect-[3/4] overflow-hidden bg-muted">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-muted">
            <span className="text-6xl opacity-30">🛍️</span>
          </div>
        )}
        
        {/* Subtle discount badge */}
        {hasDiscount && (
          <Badge 
            variant="secondary" 
            className="absolute top-3 left-3 bg-background/90 backdrop-blur-sm text-foreground text-xs font-medium"
          >
            Sale
          </Badge>
        )}
      </div>
      
      {/* Product Info - Clean and minimal */}
      <div className="mt-4 space-y-1">
        {/* Category - subtle */}
        {showCategory && product.category && (
          <p className="text-xs text-muted-foreground tracking-wide uppercase">
            {product.category.name}
          </p>
        )}
        
        {/* Product Name - underline on hover */}
        <h3 className="text-sm font-medium tracking-wide group-hover:underline underline-offset-4 transition-all">
          {product.name}
        </h3>
        
        {/* Price - simple display */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-foreground font-medium">
            ${product.price.toFixed(2)}
          </span>
          {hasDiscount && (
            <span className="text-sm text-muted-foreground line-through">
              ${product.compareAtPrice!.toFixed(2)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

/**
 * Overlay Product Card Component
 * 
 * Cards with hover overlay effects, inspired by Dapper Divine template.
 */
function OverlayProductCard({ product, storeSlug, showCategory }: { 
  product: Product; 
  storeSlug: string; 
  showCategory: boolean 
}) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const imageUrl = getProductImageUrl(product.thumbnailUrl, product.images);
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;

  return (
    <Link
      href={`/store/${storeSlug}/products/${product.slug}`}
      className="group block"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-secondary">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-secondary">
            <span className="text-6xl opacity-30">🛍️</span>
          </div>
        )}
        
        {/* Wishlist button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsWishlisted(!isWishlisted);
          }}
          className="absolute top-4 right-4 p-2 bg-background/80 backdrop-blur-sm rounded-full text-foreground hover:text-primary transition-colors opacity-0 group-hover:opacity-100"
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart 
            size={18} 
            className={cn(
              "transition-all",
              isWishlisted ? "fill-red-500 stroke-red-500" : ""
            )}
          />
        </button>

        {/* New/Sale badge */}
        {hasDiscount && (
          <span className="absolute top-4 left-4 px-3 py-1 bg-primary text-primary-foreground text-xs font-medium tracking-wider uppercase">
            Sale
          </span>
        )}

        {/* Quick add overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
          <Button 
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="w-full py-3 text-sm font-medium tracking-wider uppercase"
          >
            Quick Add
          </Button>
        </div>
      </div>

      <div className="p-4">
        {showCategory && product.category && (
          <p className="text-xs text-muted-foreground tracking-wide uppercase mb-1">
            {product.category.name}
          </p>
        )}
        <h3 className="font-serif text-lg text-foreground mb-2 group-hover:text-primary transition-colors">
          {product.name}
        </h3>
        <div className="flex items-center gap-2">
          <span className="font-sans text-foreground font-medium">
            ${product.price.toFixed(2)}
          </span>
          {hasDiscount && (
            <span className="text-sm text-muted-foreground line-through">
              ${product.compareAtPrice!.toFixed(2)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

/**
 * Product Card Skeleton for loading states
 */
export function ProductCardSkeleton() {
  return (
    <div className="group relative bg-card rounded-2xl overflow-hidden shadow-sm border">
      {/* Image Skeleton */}
      <Skeleton className="aspect-4/5 w-full" />
      
      {/* Product Info Skeleton */}
      <div className="p-5 space-y-3">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-3/4" />
        <div className="flex items-center gap-2 pt-1">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-5 w-20" />
        </div>
        <div className="flex items-center gap-2 pt-1">
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
    </div>
  );
}

/**
 * Product Grid Loading State
 */
export function ProductGridSkeleton({ 
  count = 8,
  columns = { mobile: 1, tablet: 2, desktop: 4 } 
}: { 
  count?: number; 
  columns?: { mobile: number; tablet: number; desktop: number } 
}) {
  return (
    <div 
      className="grid gap-6 lg:gap-8"
      style={{
        gridTemplateColumns: `repeat(${columns.mobile}, minmax(0, 1fr))`,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * Enhanced product grid with responsive columns and card styles
 */
export function ProductGrid({
  products,
  storeSlug,
  showCategory = false,
  cardStyle = 'standard',
  columns = { mobile: 1, tablet: 2, desktop: 4 },
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <div className="max-w-md mx-auto space-y-4">
          <div className="flex justify-center mb-4">
            <ShoppingBag className="h-20 w-20 text-muted-foreground motion-safe:animate-bounce" />
          </div>
          <h3 className="text-2xl font-bold">No Products Found</h3>
          <p className="text-muted-foreground">
            Try adjusting your filters or check back later for new arrivals.
          </p>
        </div>
      </div>
    );
  }

  // Select card component based on style
  const CardComponent = cardStyle === 'minimal' 
    ? MinimalProductCard 
    : cardStyle === 'overlay' 
    ? OverlayProductCard 
    : ProductCard;

  return (
    <div 
      className={cn(
        "grid gap-6 lg:gap-8 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500",
        `grid-cols-${columns.mobile}`,
        `sm:grid-cols-${columns.tablet}`,
        `lg:grid-cols-${Math.min(columns.desktop, 4)}`
      )}
      style={{
        gridTemplateColumns: `repeat(${columns.mobile}, minmax(0, 1fr))`,
      }}
    >
      {products.map((product, index) => (
        <div
          key={product.id}
          style={{
            '--animation-delay': `${index * 50}ms`,
          } as React.CSSProperties}
          className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500 motion-safe:[animation-delay:var(--animation-delay)]"
        >
          <CardComponent
            product={product}
            storeSlug={storeSlug}
            showCategory={showCategory}
          />
        </div>
      ))}
    </div>
  );
}
