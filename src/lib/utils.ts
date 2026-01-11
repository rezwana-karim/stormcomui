import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { randomBytes } from "crypto"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Generate a unique document number with timestamp and cryptographically secure random suffix
 * Format: PREFIX-XXXXXXXX-YYYY where XXXXXXXX is timestamp and YYYY is random alphanumeric
 * @param prefix - The prefix for the document number (e.g., "SHIP", "RX", "ADJ")
 * @returns A unique document number string
 */
export function generateDocumentNumber(prefix: string): string {
  const timestamp = Date.now().toString().slice(-8);
  // Use crypto.randomBytes for better uniqueness guarantees
  const randomSuffix = randomBytes(3).toString('hex').toUpperCase().slice(0, 4);
  return `${prefix}-${timestamp}-${randomSuffix}`;
}

/**
 * Format a number as currency
 * @param amount - The amount to format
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
