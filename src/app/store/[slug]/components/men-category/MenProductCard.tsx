"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Heart, Eye, Loader2 } from "lucide-react";
import { PriceDisplay } from "../price-display";

interface MenProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    compareAtPrice?: number | null;
    thumbnailUrl?: string | null;
    images: string;
    category?: {
      name: string;
      slug: string;
    } | null;
    isFeatured?: boolean;
  };
  storeSlug: string;
  onQuickView?: (productId: string) => void;
  className?: string;
}

/**
 * Enhanced Men's Product Card Component
 * Features: hover zoom, quick view, wishlist, size/color badges
 */
export function MenProductCard({ product, storeSlug, onQuickView, className }: MenProductCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  
  // Parse images JSON
  const images = (() => {
    try {
      const parsed = JSON.parse(product.images);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const imageUrl = product.thumbnailUrl || images[0] || null;
  const isOnSale = product.compareAtPrice && product.compareAtPrice > product.price;

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onQuickView) {
      onQuickView(product.id);
    }
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsWishlisted(!isWishlisted);
    // TODO: Integrate with wishlist API
  };

  return (
    <Link href={`/store/${storeSlug}/products/${product.slug}`}>
      <Card
        className={cn(
          "group overflow-hidden border-2 border-transparent hover:border-primary transition-all duration-300 hover:shadow-xl",
          className
        )}
      >
        <CardContent className="p-0">
          {/* Image with Hover Overlay */}
          <div className="relative aspect-square bg-muted overflow-hidden">
            {imageUrl ? (
              <>
                {/* Loading Indicator */}
                {!imageLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center bg-muted/50 backdrop-blur-sm z-10">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground/60" />
                  </div>
                )}
                <Image
                  src={imageUrl}
                  alt={product.name}
                  fill
                  className={cn(
                    "object-cover group-hover:scale-110 transition-all duration-700",
                    imageLoaded ? "opacity-100" : "opacity-0"
                  )}
                  onLoad={() => setImageLoaded(true)}
                  unoptimized
                  sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
                />
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-muted to-muted/50">
                <span className="text-6xl opacity-30">👔</span>
              </div>
            )}

            {/* Badges */}
            <div className="absolute top-3 left-3 flex flex-col gap-2 z-20">
              {isOnSale && (
                <Badge variant="destructive" className="shadow-md font-semibold">
                  Sale
                </Badge>
              )}
              {product.isFeatured && (
                <Badge className="bg-blue-600 hover:bg-blue-700 shadow-md font-semibold">
                  Featured
                </Badge>
              )}
            </div>

            {/* Wishlist Button */}
            <button
              onClick={handleWishlistToggle}
              className="absolute top-3 right-3 z-20 p-2 rounded-full bg-white/90 hover:bg-white shadow-md transition-all duration-200 hover:scale-110"
              aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            >
              <Heart
                className={cn(
                  "h-5 w-5 transition-colors",
                  isWishlisted ? "fill-red-500 text-red-500" : "text-gray-600"
                )}
              />
            </button>

            {/* Quick View Button - Appears on Hover */}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center z-10">
              <Button
                variant="secondary"
                size="lg"
                onClick={handleQuickView}
                className="shadow-lg transform scale-90 group-hover:scale-100 transition-transform"
              >
                <Eye className="mr-2 h-5 w-5" />
                Quick View
              </Button>
            </div>
          </div>

          {/* Product Info */}
          <div className="p-4 space-y-2">
            {/* Category */}
            {product.category && (
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
                {product.category.name}
              </p>
            )}

            {/* Product Name */}
            <h3 className="font-semibold text-base line-clamp-2 group-hover:text-primary transition-colors min-h-12">
              {product.name}
            </h3>

            {/* Price */}
            <PriceDisplay
              price={product.price}
              compareAtPrice={product.compareAtPrice}
              size="md"
              className="pt-1"
            />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
