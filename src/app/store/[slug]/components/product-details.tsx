"use client";

import { useState } from "react";
import { VariantSelector, type Variant } from "./variant-selector";
import { AddToCartButton } from "./add-to-cart-button";
import { PriceDisplay } from "./price-display";
import { StockBadge } from "./stock-badge";
import { Truck } from "lucide-react";
import { DiscountType, type DiscountInfo, getEffectiveDiscount } from "@/lib/discount-utils";

interface ProductDetailsProps {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    compareAtPrice: number | null;
    inventoryQty: number;
    lowStockThreshold: number;
    thumbnailUrl: string | null;
    courierPriceInsideDhaka: number | null;
    courierPriceOutsideDhaka: number | null;
    // Discount fields
    discountType?: DiscountType | null;
    discountValue?: number | null;
    discountStartDate?: Date | string | null;
    discountEndDate?: Date | string | null;
  };
  variants: Variant[];
  storeSlug: string;
  onImageChange?: (image: string) => void;
}

/**
 * Client component that connects variant selection with add-to-cart
 * Handles variant state and updates price/stock displays accordingly
 */
export function ProductDetails({
  product,
  variants,
  storeSlug,
  onImageChange,
}: ProductDetailsProps) {
  // No variant pre-selected: show product.price initially, variant price only after user selection
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);

  // Show product default price until user explicitly picks a variant
  const currentPrice = selectedVariant?.price ?? product.price;
  const currentCompareAtPrice = selectedVariant?.compareAtPrice ?? product.compareAtPrice;
  const currentInventory = selectedVariant ? selectedVariant.inventoryQty : product.inventoryQty;

  // Build discount info for product and variant
  const productDiscount: DiscountInfo = {
    discountType: product.discountType ?? null,
    discountValue: product.discountValue ?? null,
    discountStartDate: product.discountStartDate ? new Date(product.discountStartDate) : null,
    discountEndDate: product.discountEndDate ? new Date(product.discountEndDate) : null,
  };

  const variantDiscount: DiscountInfo | null = selectedVariant ? {
    discountType: selectedVariant.discountType ?? null,
    discountValue: selectedVariant.discountValue ?? null,
    discountStartDate: selectedVariant.discountStartDate ? new Date(selectedVariant.discountStartDate) : null,
    discountEndDate: selectedVariant.discountEndDate ? new Date(selectedVariant.discountEndDate) : null,
  } : null;

  // Use variant discount if active, otherwise fall back to product discount
  const effectiveDiscount = getEffectiveDiscount(productDiscount, variantDiscount);

  // Check if product has courier pricing
  const hasCourierPricing = (product.courierPriceInsideDhaka ?? 0) > 0 || (product.courierPriceOutsideDhaka ?? 0) > 0;

  const handleVariantChange = (variant: Variant) => {
    // Toggle: if already selected, deselect it (go back to default product price)
    if (selectedVariant?.id === variant.id) {
      setSelectedVariant(null);
    } else {
      setSelectedVariant(variant);
      // Update image gallery if variant has an image
      if (variant.image && onImageChange) {
        onImageChange(variant.image);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Price - updates based on variant */}
      <div className="pb-4 border-b">
        <PriceDisplay
          price={currentPrice}
          compareAtPrice={currentCompareAtPrice}
          discount={effectiveDiscount}
          size="lg"
        />
      </div>

      {/* Stock - updates based on variant */}
      <div>
        <StockBadge
          inventoryQty={currentInventory}
          lowStockThreshold={product.lowStockThreshold}
        />
      </div>

      {/* Delivery Charges */}
      {hasCourierPricing && (
        <div className="rounded-lg border bg-muted/30 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Truck className="h-5 w-5 text-primary" />
            <span className="font-medium">Delivery Charges</span>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex justify-between items-center p-2 rounded bg-background">
              <span className="text-muted-foreground">Inside Dhaka</span>
              <span className="font-semibold">
                {(product.courierPriceInsideDhaka ?? 0) > 0
                  ? `৳${(product.courierPriceInsideDhaka ?? 0).toFixed(2)}`
                  : "Free"}
              </span>
            </div>
            <div className="flex justify-between items-center p-2 rounded bg-background">
              <span className="text-muted-foreground">Outside Dhaka</span>
              <span className="font-semibold">
                {(product.courierPriceOutsideDhaka ?? 0) > 0
                  ? `৳${(product.courierPriceOutsideDhaka ?? 0).toFixed(2)}`
                  : "Free"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Variants */}
      {variants.length >= 1 && (
        <VariantSelector
          variants={variants}
          selectedVariantId={selectedVariant?.id ?? null}
          onVariantChange={handleVariantChange}
        />
      )}

      {/* Add to Cart - receives selected variant and courier prices */}
      <AddToCartButton
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          inventoryQty: product.inventoryQty,
          thumbnailUrl: product.thumbnailUrl,
          courierPriceInsideDhaka: product.courierPriceInsideDhaka,
          courierPriceOutsideDhaka: product.courierPriceOutsideDhaka,
          // Product-level discount fields
          discountType: product.discountType,
          discountValue: product.discountValue,
          discountStartDate: product.discountStartDate,
          discountEndDate: product.discountEndDate,
        }}
        variant={
          selectedVariant
            ? {
                id: selectedVariant.id,
                sku: selectedVariant.sku,
                price: selectedVariant.price,
                inventoryQty: selectedVariant.inventoryQty,
                // Variant-level discount fields (takes priority if set)
                discountType: selectedVariant.discountType,
                discountValue: selectedVariant.discountValue,
                discountStartDate: selectedVariant.discountStartDate,
                discountEndDate: selectedVariant.discountEndDate,
              }
            : null
        }
        storeSlug={storeSlug}
      />
    </div>
  );
}
