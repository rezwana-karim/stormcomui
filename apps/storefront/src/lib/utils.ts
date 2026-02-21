import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { createId } from '@paralleldrive/cuid2'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Returns the app base URL with the correct protocol.
 * Uses https:// in production and http:// in all other environments.
 * Prevents SSLCommerz from treating callback URLs as relative paths when
 * NEXT_PUBLIC_APP_URL is set without a protocol (e.g. "codestormhub.live").
 */
export function getAppUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!envUrl) return 'http://localhost:3000';
  if (envUrl.startsWith('http://') || envUrl.startsWith('https://')) return envUrl;
  // Choose protocol based on environment: https in production, http otherwise
  const protocol = process.env.NODE_ENV === 'production' ? 'https://' : 'http://';
  return `${protocol}${envUrl}`;
}

/**
 * Format a number as currency
 * @param amount - The amount to format (in paisa)
 * @param currency - The currency code (default: BDT)
 * @param locale - The locale for formatting (default: en-US)
 */
export function formatCurrency(
  amount: number,
  currency: string = "BDT",
  locale: string = "en-US"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 100); // Assuming amounts are stored in paisa
}

/**
 * Format a number as currency from taka (not paisa)
 * @param amount - The amount in taka
 * @param currency - The currency code (default: BDT)
 * @param locale - The locale for formatting (default: en-US)
 */
export function formatCurrencyFromTaka(
  amount: number,
  currency: string = "BDT",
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
export const formatCurrencyFromDollars = formatCurrencyFromTaka;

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

/**
 * Sanitize and generate a safe filename for uploads.
 * - Extracts extension and validates against whitelist
 * - Blocks path traversal characters
 * - Generates CUID-based filename
 * - Returns { safeFilename, extension } or throws on error
 */
export function sanitizeAndGenerateFilename(
  originalName: string,
  allowedExtensions: Set<string>
): { safeFilename: string; extension: string } {
  // Extract extension
  const lastDot = originalName.lastIndexOf('.');
  if (lastDot === -1) {
    throw new Error('Missing file extension');
  }
  const ext = originalName.substring(lastDot + 1).toLowerCase();

  // Block path traversal and invalid chars
  if (ext.includes('/') || ext.includes('\\') || ext.includes('..')) {
    throw new Error('Invalid file extension');
  }
  // Only allow whitelisted extensions
  if (!allowedExtensions.has(ext)) {
    throw new Error('File type not allowed');
  }

  // Generate CUID-based filename
  const cuid = createId();
  const safeFilename = `${cuid}.${ext}`;
  return { safeFilename, extension: ext };
}

