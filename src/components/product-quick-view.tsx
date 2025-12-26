"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  IconPackage,
  IconShoppingCart,
  IconEye,
  IconStar,
  IconStarFilled,
} from "@tabler/icons-react";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";

export interface ProductQuickViewData {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  compareAtPrice?: number | null;
  sku?: string | null;
  images?: { url: string; alt?: string }[];
  category?: { name: string; slug: string } | null;
  brand?: { name: string } | null;
  inventory?: number;
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
  rating?: number;
  reviewCount?: number;
}

interface ProductQuickViewProps {
  product?: ProductQuickViewData;
  productId?: string;
  storeId?: string;
  children: React.ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  onAddToCart?: (productId: string) => void;
  onViewDetails?: (productId: string) => void;
}

export function ProductQuickView({
  product: initialProduct,
  productId,
  storeId,
  children,
  side = "right",
  align = "start",
  onAddToCart,
  onViewDetails,
}: ProductQuickViewProps) {
  const [product, setProduct] = React.useState<ProductQuickViewData | null>(
    initialProduct || null
  );
  const [isLoading, setIsLoading] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false);

  // Fetch product data on hover if not provided
  React.useEffect(() => {
    if (!isOpen || product || !productId) return;

    const fetchProduct = async () => {
      setIsLoading(true);
      setHasError(false);

      try {
        const params = new URLSearchParams();
        if (storeId) params.set("storeId", storeId);

        const response = await fetch(
          `/api/products/${productId}?${params.toString()}`
        );
        if (!response.ok) throw new Error("Failed to fetch product");

        const data = await response.json();
        setProduct(data);
      } catch (error) {
        console.error("Failed to fetch product:", error);
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProduct();
  }, [isOpen, product, productId, storeId]);

  const handleAddToCart = () => {
    if (product && onAddToCart) {
      onAddToCart(product.id);
    }
  };

  const handleViewDetails = () => {
    if (product && onViewDetails) {
      onViewDetails(product.id);
    }
  };

  const discount =
    product?.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(
          ((product.compareAtPrice - product.price) / product.compareAtPrice) *
            100
        )
      : null;

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star}>
            {star <= rating ? (
              <IconStarFilled className="size-3 text-yellow-500" />
            ) : (
              <IconStar className="size-3 text-muted-foreground" />
            )}
          </span>
        ))}
      </div>
    );
  };

  return (
    <HoverCard openDelay={300} closeDelay={100} onOpenChange={setIsOpen}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent
        side={side}
        align={align}
        className="w-80 p-0 overflow-hidden"
      >
        {isLoading ? (
          <ProductQuickViewSkeleton />
        ) : hasError ? (
          <div className="p-4 text-center text-muted-foreground">
            <IconPackage className="size-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Unable to load product</p>
          </div>
        ) : product ? (
          <div className="flex flex-col">
            {/* Product image */}
            {product.images?.[0] ? (
              <div className="relative aspect-video bg-muted overflow-hidden">
                <Image
                  src={product.images[0].url}
                  alt={product.images[0].alt || product.name}
                  fill
                  className="object-cover"
                  sizes="320px"
                />
                {discount && (
                  <Badge
                    variant="destructive"
                    className="absolute top-2 right-2"
                  >
                    -{discount}%
                  </Badge>
                )}
                {product.status === "DRAFT" && (
                  <Badge
                    variant="secondary"
                    className="absolute top-2 left-2"
                  >
                    Draft
                  </Badge>
                )}
              </div>
            ) : (
              <div className="aspect-video bg-muted flex items-center justify-center">
                <IconPackage className="size-12 text-muted-foreground opacity-50" />
              </div>
            )}

            {/* Product details */}
            <div className="p-4 space-y-3">
              {/* Category & Brand */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {product.category && (
                  <span className="truncate">{product.category.name}</span>
                )}
                {product.category && product.brand && <span>•</span>}
                {product.brand && (
                  <span className="truncate">{product.brand.name}</span>
                )}
              </div>

              {/* Name */}
              <h4 className="font-semibold leading-tight line-clamp-2">
                {product.name}
              </h4>

              {/* Rating */}
              {product.rating !== undefined && product.reviewCount !== undefined && (
                <div className="flex items-center gap-2">
                  {renderStars(product.rating)}
                  <span className="text-xs text-muted-foreground">
                    ({product.reviewCount})
                  </span>
                </div>
              )}

              {/* Description */}
              {product.description && (
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {product.description}
                </p>
              )}

              {/* Price */}
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold">
                  {formatCurrency(product.price)}
                </span>
                {product.compareAtPrice &&
                  product.compareAtPrice > product.price && (
                    <span className="text-sm text-muted-foreground line-through">
                      {formatCurrency(product.compareAtPrice)}
                    </span>
                  )}
              </div>

              {/* SKU & Inventory */}
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                {product.sku && <span>SKU: {product.sku}</span>}
                {product.inventory !== undefined && (
                  <span
                    className={
                      product.inventory <= 5
                        ? "text-destructive"
                        : product.inventory <= 20
                        ? "text-yellow-600"
                        : "text-green-600"
                    }
                  >
                    {product.inventory} in stock
                  </span>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                {onViewDetails && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={handleViewDetails}
                    asChild
                  >
                    <Link href={`/dashboard/products/${product.slug || product.id}`}>
                      <IconEye className="size-4 mr-1" />
                      View Details
                    </Link>
                  </Button>
                )}
                {onAddToCart && product.status === "ACTIVE" && (
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={handleAddToCart}
                    disabled={product.inventory === 0}
                  >
                    <IconShoppingCart className="size-4 mr-1" />
                    Add to Cart
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <ProductQuickViewSkeleton />
        )}
      </HoverCardContent>
    </HoverCard>
  );
}

function ProductQuickViewSkeleton() {
  return (
    <div className="flex flex-col">
      <Skeleton className="aspect-video" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="flex gap-2 pt-2">
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 flex-1" />
        </div>
      </div>
    </div>
  );
}

// Export a simpler variant for product names in tables/lists
export function ProductNameWithQuickView({
  product,
  storeId,
  className,
  onAddToCart,
}: {
  product: ProductQuickViewData;
  storeId?: string;
  className?: string;
  onAddToCart?: (productId: string) => void;
}) {
  return (
    <ProductQuickView
      product={product}
      storeId={storeId}
      side="right"
      align="start"
      onAddToCart={onAddToCart}
      onViewDetails={() => {}}
    >
      <Link
        href={`/dashboard/products/${product.slug || product.id}`}
        className={`hover:underline cursor-pointer font-medium ${className}`}
      >
        {product.name}
      </Link>
    </ProductQuickView>
  );
}
