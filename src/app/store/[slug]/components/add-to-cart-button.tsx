"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCart } from "@/lib/stores/cart-store";
import { 
  DiscountType, 
  isDiscountActive, 
  calculateDiscountedPrice,
  type DiscountInfo 
} from "@/lib/discount-utils";

interface AddToCartButtonProps {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    inventoryQty: number;
    thumbnailUrl?: string | null;
    courierPriceInsideDhaka?: number | null;
    courierPriceOutsideDhaka?: number | null;
    // Discount fields
    discountType?: DiscountType | null;
    discountValue?: number | null;
    discountStartDate?: Date | string | null;
    discountEndDate?: Date | string | null;
  };
  variant?: {
    id: string;
    sku: string;
    price?: number | null;
    inventoryQty: number;
    // Variant discount fields
    discountType?: DiscountType | null;
    discountValue?: number | null;
    discountStartDate?: Date | string | null;
    discountEndDate?: Date | string | null;
  } | null;
  storeSlug: string;
  className?: string;
}

/**
 * Add to cart button with quantity selector and loading states
 * Manages cart state in localStorage
 */
export function AddToCartButton({
  product,
  variant,
  storeSlug,
  className,
}: AddToCartButtonProps) {
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  
  // Use Zustand selectors for proper reactive subscriptions
  const addItem = useCart((state) => state.addItem);
  const setStoreSlug = useCart((state) => state.setStoreSlug);

  // Initialize store slug
  useEffect(() => {
    setStoreSlug(storeSlug);
  }, [storeSlug, setStoreSlug]);

  const maxQuantity = variant?.inventoryQty || product.inventoryQty;
  const isOutOfStock = maxQuantity === 0;
  const basePrice = variant?.price || product.price;

  // Calculate discount - variant discount takes priority if set
  const variantDiscount: DiscountInfo | null = variant?.discountType && variant.discountType !== 'NONE' ? {
    discountType: variant.discountType ?? null,
    discountValue: variant.discountValue ?? null,
    discountStartDate: variant.discountStartDate ? new Date(variant.discountStartDate) : null,
    discountEndDate: variant.discountEndDate ? new Date(variant.discountEndDate) : null,
  } : null;
  
  const productDiscount: DiscountInfo = {
    discountType: product.discountType ?? null,
    discountValue: product.discountValue ?? null,
    discountStartDate: product.discountStartDate ? new Date(product.discountStartDate) : null,
    discountEndDate: product.discountEndDate ? new Date(product.discountEndDate) : null,
  };
  
  // Use variant discount if available, otherwise use product discount
  const effectiveDiscount = variantDiscount ?? productDiscount;
  const hasActiveDiscount = isDiscountActive(effectiveDiscount);
  const discountResult = hasActiveDiscount ? calculateDiscountedPrice(basePrice, effectiveDiscount) : null;
  const finalPrice = discountResult?.finalPrice ?? basePrice;

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => {
      const newQty = prev + delta;
      return Math.max(1, Math.min(newQty, maxQuantity));
    });
  };

  const handleAddToCart = async () => {
    setIsAdding(true);

    try {
      // Add item to Zustand cart store with discount info
      addItem({
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        variantId: variant?.id,
        variantSku: variant?.sku,
        price: finalPrice,
        originalPrice: basePrice,
        quantity,
        thumbnailUrl: product.thumbnailUrl,
        courierPriceInsideDhaka: product.courierPriceInsideDhaka,
        courierPriceOutsideDhaka: product.courierPriceOutsideDhaka,
        // Discount info for display (use effective discount)
        discountType: hasActiveDiscount ? effectiveDiscount.discountType : null,
        discountValue: hasActiveDiscount ? effectiveDiscount.discountValue : null,
        discountAmount: discountResult?.discountAmount ?? 0,
      });

      toast.success("Added to cart", {
        description: `${quantity}x ${product.name} added to your cart.`,
      });

      setQuantity(1); // Reset quantity after adding
    } catch {
      toast.error("Error", {
        description: "Failed to add item to cart. Please try again.",
      });
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Quantity Selector */}
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium">Quantity:</label>
        <div className="flex items-center border rounded-md">
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10"
            disabled={quantity <= 1 || isOutOfStock}
            onClick={() => handleQuantityChange(-1)}
          >
            <Minus className="h-4 w-4" />
            <span className="sr-only">Decrease quantity</span>
          </Button>

          <div className="px-4 py-2 min-w-12 text-center font-medium">
            {quantity}
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10"
            disabled={quantity >= maxQuantity || isOutOfStock}
            onClick={() => handleQuantityChange(1)}
          >
            <Plus className="h-4 w-4" />
            <span className="sr-only">Increase quantity</span>
          </Button>
        </div>

        {maxQuantity > 0 && maxQuantity <= 10 && (
          <span className="text-sm text-muted-foreground">
            ({maxQuantity} available)
          </span>
        )}
      </div>

      {/* Add to Cart Button */}
      <Button
        size="lg"
        className="w-full"
        disabled={isOutOfStock || isAdding}
        onClick={handleAddToCart}
      >
        <ShoppingCart className="mr-2 h-5 w-5" />
        {isOutOfStock
          ? "Out of Stock"
          : isAdding
          ? "Adding..."
          : "Add to Cart"}
      </Button>
    </div>
  );
}
