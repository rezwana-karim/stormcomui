import { cn } from "@/lib/utils";
import { ProductCard } from "./product-card";
import { DiscountType } from "@prisma/client";
import type { ProductCardStyle } from "@/lib/storefront/types";

interface Product {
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
  category?: {
    name: string;
    slug: string;
  } | null;
  isFeatured?: boolean;
}

interface ProductGridProps {
  products: Product[];
  storeSlug: string;
  className?: string;
  columns?: {
    mobile?: number;
    tablet?: number;
    desktop?: number;
  };
  /** Card visual style variant */
  cardStyle?: ProductCardStyle;
}

/**
 * Responsive product grid wrapper
 * Configurable columns for different breakpoints
 */
export function ProductGrid({
  products,
  storeSlug,
  className,
  columns = {
    mobile: 1,
    tablet: 2,
    desktop: 4,
  },
  cardStyle,
}: ProductGridProps) {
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

  return (
    <div className={gridClasses}>
      {products.map((product) => (
        <ProductCard
          key={product.slug}
          product={product}
          storeSlug={storeSlug}
          cardStyle={cardStyle}
        />
      ))}
    </div>
  );
}
