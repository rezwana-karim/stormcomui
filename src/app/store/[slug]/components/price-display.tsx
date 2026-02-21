"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useStoreCurrency } from "@/components/storefront/store-url-provider";
import { 
  isDiscountActive, 
  calculateDiscountedPrice,
  type DiscountInfo 
} from "@/lib/discount-utils";

interface PriceDisplayProps {
  price: number;
  compareAtPrice?: number | null;
  discount?: DiscountInfo | null;
  className?: string;
  showDiscount?: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * Price display component with sale price and product discount support
 * Shows current price, compare-at price, and discount badge.
 * Uses store currency from context for proper currency formatting.
 */
export function PriceDisplay({
  price,
  compareAtPrice,
  discount,
  className,
  showDiscount = true,
  size = "md",
}: PriceDisplayProps) {
  const { fmtPrice } = useStoreCurrency();

  // Check if product discount is active
  const hasActiveDiscount = discount && isDiscountActive(discount);
  
  // Calculate discounted price if discount is active
  const discountResult = hasActiveDiscount 
    ? calculateDiscountedPrice(price, discount!)
    : null;
  
  // Determine final display price and original price
  const displayPrice = discountResult?.finalPrice ?? price;
  const originalPrice = hasActiveDiscount 
    ? price 
    : (compareAtPrice && compareAtPrice > price ? compareAtPrice : null);
  
  // Calculate discount percentage
  const discountPercentage = hasActiveDiscount
    ? discountResult!.discountPercentage
    : (originalPrice ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100) : 0);

  const hasAnyDiscount = hasActiveDiscount || (compareAtPrice && compareAtPrice > price);

  const sizeClasses = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
  };

  const compareSizeClasses = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
  };

  return (
    <div className={cn("flex items-center gap-2 flex-wrap", className)}>
      <span className={cn("font-bold text-foreground", sizeClasses[size])}>
        {fmtPrice(displayPrice)}
      </span>

      {hasAnyDiscount && originalPrice && (
        <>
          <span
            className={cn(
              "font-medium text-muted-foreground line-through",
              compareSizeClasses[size]
            )}
          >
            {fmtPrice(originalPrice)}
          </span>

          {showDiscount && discountPercentage > 0 && (
            <Badge variant="destructive" className="text-xs">
              -{Math.round(discountPercentage)}%
            </Badge>
          )}
        </>
      )}
    </div>
  );
}
