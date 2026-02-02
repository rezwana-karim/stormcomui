import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format a number as currency
 * @param amount - The amount to format (in cents)
 * @param currency - The currency code (default: USD)
 * @param locale - The locale for formatting (default: en-US)
 */
export function formatCurrency(
  amount: number,
  currency: string = "USD",
  locale: string = "en-US"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 100); // Assuming amounts are stored in cents
}

/**
 * Format a number as currency from dollars (not cents)
 * @param amount - The amount in dollars
 * @param currency - The currency code (default: USD)
 * @param locale - The locale for formatting (default: en-US)
 */
export function formatCurrencyFromDollars(
  amount: number,
  currency: string = "USD",
  locale: string = "en-US"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Alias for backward compatibility
export const formatCurrencyFromTaka = formatCurrencyFromDollars;

/**
 * Get the first image URL from a product's image data
 * Handles both thumbnailUrl and JSON-encoded images array
 */
export function getProductImageUrl(
  thumbnailUrl: string | null | undefined,
  imagesJson: string | null | undefined
): string | null {
  // Try thumbnail first
  if (thumbnailUrl) {
    return thumbnailUrl;
  }

  // Parse images JSON array
  if (imagesJson) {
    try {
      const images = JSON.parse(imagesJson);
      if (Array.isArray(images) && images.length > 0) {
        return images[0];
      }
    } catch {
      // Invalid JSON, ignore
    }
  }

  return null;
}
