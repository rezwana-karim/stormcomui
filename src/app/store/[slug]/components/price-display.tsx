import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { 
  DiscountType, 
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
 * Shows current price, compare-at price, and discount badge
 * Product discount takes precedence over compare-at price
 */
export function PriceDisplay({
  price,
  compareAtPrice,
  discount,
  className,
  showDiscount = true,
  size = "md",
}: PriceDisplayProps) {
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
        ৳{displayPrice.toFixed(2)}
      </span>

      {hasAnyDiscount && originalPrice && (
        <>
          <span
            className={cn(
              "font-medium text-muted-foreground line-through",
              compareSizeClasses[size]
            )}
          >
            ৳{originalPrice.toFixed(2)}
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
