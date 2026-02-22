"use client";

import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DiscountType } from "@prisma/client";

export interface Variant {
  id: string;
  name: string;
  sku: string;
  price?: number | null;
  compareAtPrice?: number | null;
  inventoryQty: number;
  options: string; // JSON string
  isDefault: boolean;
  image?: string | null;
  // Discount fields for variant-level discounts
  discountType?: DiscountType | null;
  discountValue?: number | null;
  discountStartDate?: Date | null;
  discountEndDate?: Date | null;
}

interface VariantSelectorProps {
  variants: Variant[];
  selectedVariantId?: string | null;
  onVariantChange?: (variant: Variant) => void;
  className?: string;
}

/**
 * Variant selector component with visual feedback
 * Handles size, color, and other product options
 * Falls back to variant names if options are empty
 */
export function VariantSelector({
  variants,
  selectedVariantId,
  onVariantChange,
  className,
}: VariantSelectorProps) {
  // Use external selectedVariantId if provided, otherwise manage locally
  const selectedVariant = selectedVariantId
    ? variants.find((v) => v.id === selectedVariantId) ?? null
    : null;

  // Early return if no variants
  if (variants.length === 0) {
    return null;
  }

  // Parse variant options from all variants to get available option types
  const optionTypes = new Map<string, Set<string>>();
  let hasValidOptions = false;

  variants.forEach((variant) => {
    try {
      const options = JSON.parse(variant.options);
      if (options && typeof options === 'object' && Object.keys(options).length > 0) {
        hasValidOptions = true;
        Object.entries(options).forEach(([key, value]) => {
          if (!optionTypes.has(key)) {
            optionTypes.set(key, new Set());
          }
          optionTypes.get(key)!.add(String(value));
        });
      }
    } catch {
      // Skip invalid JSON
    }
  });

  const handleVariantSelect = (variant: Variant) => {
    onVariantChange?.(variant);
  };

  // Fallback: If no valid options, show variant names as buttons
  if (!hasValidOptions) {
    return (
      <div className={cn("space-y-4", className)}>
        <div className="space-y-2">
          <Label>
            Variant:{" "}
            <span className="font-semibold">{selectedVariant ? selectedVariant.name : "Select a variant"}</span>
          </Label>

          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => {
              const isSelected = selectedVariant?.id === variant.id;
              const isOutOfStock = variant.inventoryQty === 0;

              return (
                <Button
                  key={variant.id}
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  disabled={isOutOfStock}
                  onClick={() => handleVariantSelect(variant)}
                  className={cn(
                    "min-w-12",
                    isOutOfStock && "opacity-50 cursor-not-allowed line-through"
                  )}
                >
                  {variant.name}
                  {isOutOfStock && (
                    <span className="ml-1 text-xs">(Out)</span>
                  )}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Variant Info */}
        {selectedVariant && (
          <div className="text-sm text-muted-foreground">
            <p>SKU: {selectedVariant.sku}</p>
            {selectedVariant.inventoryQty > 0 && selectedVariant.inventoryQty <= 5 && (
              <p className="text-yellow-600 font-medium">
                Only {selectedVariant.inventoryQty} left in stock
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {Array.from(optionTypes.entries()).map(([optionName, optionValues]) => (
        <div key={optionName} className="space-y-2">
          <Label className="capitalize">
            {optionName}:{" "}
            <span className="font-semibold">
              {(() => {
                if (!selectedVariant) return "Select";
                try {
                  const opts = JSON.parse(selectedVariant.options);
                  return opts[optionName] || "";
                } catch {
                  return "";
                }
              })()}
            </span>
          </Label>

          <div className="flex flex-wrap gap-2">
            {Array.from(optionValues).map((value) => {
              // Find variant that matches this option value
              const matchingVariant = variants.find((v) => {
                try {
                  const opts = JSON.parse(v.options);
                  return opts[optionName] === value;
                } catch {
                  return false;
                }
              });

              if (!matchingVariant) return null;

              const isSelected = selectedVariant?.id === matchingVariant.id;
              const isOutOfStock = matchingVariant.inventoryQty === 0;

              return (
                <Button
                  key={value}
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  disabled={isOutOfStock}
                  onClick={() => handleVariantSelect(matchingVariant)}
                  className={cn(
                    "min-w-12",
                    isOutOfStock && "opacity-50 cursor-not-allowed line-through"
                  )}
                >
                  {value}
                  {isOutOfStock && (
                    <span className="ml-1 text-xs">(Out)</span>
                  )}
                </Button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Variant Info */}
      {selectedVariant && (
        <div className="text-sm text-muted-foreground">
          <p>SKU: {selectedVariant.sku}</p>
          {selectedVariant.inventoryQty > 0 && selectedVariant.inventoryQty <= 5 && (
            <p className="text-yellow-600 font-medium">
              Only {selectedVariant.inventoryQty} left in stock
            </p>
          )}
        </div>
      )}
    </div>
  );
}
