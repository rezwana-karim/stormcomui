"use client";

import { useState, useMemo } from "react";
import { VariantSelector, type Variant } from "./variant-selector";
import { AddToCartButton } from "./add-to-cart-button";
import { PriceDisplay } from "./price-display";
import { StockBadge } from "./stock-badge";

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
  const defaultVariant = useMemo(
    () => variants.find((v) => v.isDefault) || variants[0] || null,
    [variants]
  );
  
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(defaultVariant);

  // Calculate current price and inventory based on variant selection
  const currentPrice = selectedVariant?.price ?? product.price;
  const currentCompareAtPrice = selectedVariant?.compareAtPrice ?? product.compareAtPrice;
  const currentInventory = selectedVariant?.inventoryQty ?? product.inventoryQty;

  const handleVariantChange = (variant: Variant) => {
    setSelectedVariant(variant);
    // Update image gallery if variant has an image
    if (variant.image && onImageChange) {
      onImageChange(variant.image);
    }
  };

  return (
    <div className="space-y-6">
      {/* Price - updates based on variant */}
      <div className="pb-4 border-b">
        <PriceDisplay
          price={currentPrice}
          compareAtPrice={currentCompareAtPrice}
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

      {/* Variants */}
      {variants.length >= 1 && (
        <VariantSelector
          variants={variants}
          onVariantChange={handleVariantChange}
        />
      )}

      {/* Add to Cart - receives selected variant */}
      <AddToCartButton
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          inventoryQty: product.inventoryQty,
          thumbnailUrl: product.thumbnailUrl,
        }}
        variant={
          selectedVariant
            ? {
                id: selectedVariant.id,
                sku: selectedVariant.sku,
                price: selectedVariant.price,
                inventoryQty: selectedVariant.inventoryQty,
              }
            : null
        }
        storeSlug={storeSlug}
      />
    </div>
  );
}
