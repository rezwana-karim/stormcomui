// src/lib/discount-utils.ts
// Discount calculation utilities for products and variants
// Used across storefront, cart, and checkout

import { DiscountType } from "@prisma/client";

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface DiscountInfo {
  discountType: DiscountType | null;
  discountValue: number | null;
  discountStartDate: Date | null;
  discountEndDate: Date | null;
}

export interface PriceInfo {
  price: number;
  compareAtPrice?: number | null;
}

export interface CalculatedDiscount {
  originalPrice: number;
  finalPrice: number;
  discountAmount: number;
  discountPercentage: number;
  isDiscountActive: boolean;
  discountType: DiscountType;
}

// ============================================================================
// DISCOUNT VALIDATION
// ============================================================================

/**
 * Check if a discount is currently active based on dates
 * @param startDate - Optional discount start date
 * @param endDate - Optional discount end date
 * @returns Whether the discount is currently valid
 */
export function isDiscountDateValid(
  startDate: Date | string | null | undefined,
  endDate: Date | string | null | undefined
): boolean {
  const now = new Date();
  
  // Parse dates if they're strings
  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;
  
  // If start date is set and current time is before start, discount is not active
  if (start && now < start) {
    return false;
  }
  
  // If end date is set and current time is after end, discount is not active
  if (end && now > end) {
    return false;
  }
  
  return true;
}

/**
 * Check if a discount is active (has valid type, value, and within date range)
 * @param discount - Discount information
 * @returns Whether the discount should be applied
 */
export function isDiscountActive(discount: DiscountInfo): boolean {
  // No discount if type is NONE or null
  if (!discount.discountType || discount.discountType === DiscountType.NONE) {
    return false;
  }
  
  // No discount if value is not set or is 0
  if (!discount.discountValue || discount.discountValue <= 0) {
    return false;
  }
  
  // Check date validity
  return isDiscountDateValid(discount.discountStartDate, discount.discountEndDate);
}

// ============================================================================
// DISCOUNT CALCULATION
// ============================================================================

/**
 * Calculate the discounted price for a product or variant
 * @param originalPrice - The original price before discount
 * @param discount - Discount information
 * @returns Calculated discount details
 */
export function calculateDiscountedPrice(
  originalPrice: number,
  discount: DiscountInfo
): CalculatedDiscount {
  const isActive = isDiscountActive(discount);
  
  if (!isActive) {
    return {
      originalPrice,
      finalPrice: originalPrice,
      discountAmount: 0,
      discountPercentage: 0,
      isDiscountActive: false,
      discountType: DiscountType.NONE,
    };
  }
  
  let discountAmount: number;
  let discountPercentage: number;
  
  switch (discount.discountType) {
    case DiscountType.PERCENTAGE:
      discountPercentage = Math.min(discount.discountValue!, 100);
      discountAmount = (originalPrice * discountPercentage) / 100;
      break;
      
    case DiscountType.FIXED:
    case DiscountType.FIXED_AMOUNT:
      discountAmount = Math.min(discount.discountValue!, originalPrice);
      discountPercentage = (discountAmount / originalPrice) * 100;
      break;
      
    case DiscountType.FREE_SHIPPING:
      // FREE_SHIPPING does not affect product price
      return {
        originalPrice,
        finalPrice: originalPrice,
        discountAmount: 0,
        discountPercentage: 0,
        isDiscountActive: true,
        discountType: DiscountType.FREE_SHIPPING,
      };
      
    default:
      return {
        originalPrice,
        finalPrice: originalPrice,
        discountAmount: 0,
        discountPercentage: 0,
        isDiscountActive: false,
        discountType: DiscountType.NONE,
      };
  }
  
  // Round to 2 decimal places
  const finalPrice = Math.max(0, Math.round((originalPrice - discountAmount) * 100) / 100);
  discountAmount = Math.round(discountAmount * 100) / 100;
  discountPercentage = Math.round(discountPercentage * 10) / 10;
  
  return {
    originalPrice,
    finalPrice,
    discountAmount,
    discountPercentage,
    isDiscountActive: true,
    discountType: discount.discountType!,
  };
}

/**
 * Get the effective discount for a product/variant combination
 * Variant discount takes precedence if set
 * @param productDiscount - Product-level discount
 * @param variantDiscount - Variant-level discount (optional)
 * @returns The discount to use
 */
export function getEffectiveDiscount(
  productDiscount: DiscountInfo,
  variantDiscount?: DiscountInfo | null
): DiscountInfo {
  // If variant has an active discount, use it
  if (variantDiscount && isDiscountActive(variantDiscount)) {
    return variantDiscount;
  }
  
  // Otherwise, use product discount
  return productDiscount;
}

/**
 * Calculate final price considering both compare-at price and discounts
 * The lowest price between discount and compare-at price is used
 * @param price - Base price
 * @param compareAtPrice - Compare at price (original price for sale)
 * @param discount - Discount information
 * @returns The final selling price and discount details
 */
export function calculateFinalPrice(
  price: number,
  compareAtPrice: number | null | undefined,
  discount: DiscountInfo
): CalculatedDiscount & { showCompareAt: boolean; compareAtPrice: number | null } {
  const discountResult = calculateDiscountedPrice(price, discount);
  
  // If compareAtPrice is set and higher than price, it's already a sale price
  const hasSalePrice = !!(compareAtPrice && compareAtPrice > price);
  
  // The displayed "original" price is either compareAtPrice or price
  const displayOriginalPrice = hasSalePrice ? compareAtPrice! : price;
  
  return {
    ...discountResult,
    // If discount is active, show the original price as compare at
    showCompareAt: discountResult.isDiscountActive || hasSalePrice,
    compareAtPrice: discountResult.isDiscountActive 
      ? price 
      : (hasSalePrice ? compareAtPrice! : null),
    originalPrice: displayOriginalPrice,
    discountPercentage: discountResult.isDiscountActive
      ? discountResult.discountPercentage
      : (hasSalePrice ? Math.round(((compareAtPrice! - price) / compareAtPrice!) * 100) : 0),
  };
}

// ============================================================================
// FORMATTING UTILITIES
// ============================================================================

/**
 * Format discount badge text
 * @param discountType - Type of discount
 * @param discountValue - Discount value
 * @returns Formatted badge text
 */
export function formatDiscountBadge(
  discountType: DiscountType,
  discountValue: number
): string {
  switch (discountType) {
    case DiscountType.PERCENTAGE:
      return `-${Math.round(discountValue)}%`;
    case DiscountType.FIXED:
    case DiscountType.FIXED_AMOUNT:
      return `-৳${discountValue.toFixed(2)}`;
    case DiscountType.FREE_SHIPPING:
      return 'Free Shipping';
    default:
      return '';
  }
}

/**
 * Get discount display info for UI
 * @param discount - Discount information
 * @param price - Base price
 * @returns Display information for the discount
 */
export function getDiscountDisplayInfo(discount: DiscountInfo, price: number): {
  isActive: boolean;
  badgeText: string;
  savings: number;
  finalPrice: number;
  percentOff: number;
} {
  if (!isDiscountActive(discount)) {
    return {
      isActive: false,
      badgeText: '',
      savings: 0,
      finalPrice: price,
      percentOff: 0,
    };
  }
  
  const calculated = calculateDiscountedPrice(price, discount);
  
  return {
    isActive: true,
    badgeText: formatDiscountBadge(discount.discountType!, discount.discountValue!),
    savings: calculated.discountAmount,
    finalPrice: calculated.finalPrice,
    percentOff: calculated.discountPercentage,
  };
}

// ============================================================================
// EXPORT DISCOUNT TYPE FOR CONVENIENCE
// ============================================================================

export { DiscountType };
