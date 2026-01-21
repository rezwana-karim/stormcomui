"use client";

import { cn } from "@/lib/utils";
import { MenProductCard } from "./MenProductCard";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface Product {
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
}

interface MenProductGridProps {
  products: Product[];
  storeSlug: string;
  onQuickView?: (productId: string) => void;
  className?: string;
  columns?: {
    mobile?: number;
    tablet?: number;
    desktop?: number;
  };
  showLoadMore?: boolean;
  isLoading?: boolean;
  onLoadMore?: () => void;
}

/**
 * Enhanced Men's Product Grid Component
 * Features: responsive columns, pagination/load more, empty state
 */
export function MenProductGrid({
  products,
  storeSlug,
  onQuickView,
  className,
  columns = {
    mobile: 1,
    tablet: 2,
    desktop: 4,
  },
  showLoadMore = false,
  isLoading = false,
  onLoadMore,
}: MenProductGridProps) {
  const gridClasses = cn(
    "grid gap-6",
    {
      "grid-cols-1": columns.mobile === 1,
      "grid-cols-2": columns.mobile === 2,
      "sm:grid-cols-2": columns.tablet === 2,
      "sm:grid-cols-3": columns.tablet === 3,
      "md:grid-cols-3": columns.desktop === 3,
      "md:grid-cols-4": columns.desktop === 4,
      "lg:grid-cols-4": columns.desktop === 4,
      "lg:grid-cols-5": columns.desktop === 5,
    },
    className
  );

  if (products.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4">
        <div className="text-6xl mb-4">🔍</div>
        <h3 className="text-xl font-semibold mb-2">No products found</h3>
        <p className="text-muted-foreground text-center max-w-md">
          Try adjusting your filters or search criteria to find what you&apos;re looking for.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className={gridClasses}>
        {products.map((product) => (
          <MenProductCard
            key={product.id}
            product={product}
            storeSlug={storeSlug}
            onQuickView={onQuickView}
          />
        ))}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Load More Button */}
      {showLoadMore && !isLoading && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="lg"
            onClick={onLoadMore}
            className="min-w-[200px]"
          >
            Load More Products
          </Button>
        </div>
      )}
    </div>
  );
}
