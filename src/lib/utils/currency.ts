/**
 * Currency Formatting Utility
 * 
 * Centralized currency formatting for the StormCom platform.
 * 
 * IMPORTANT: Platform default is BDT (Bangladeshi Taka) based on requirements.
 * Multi-currency support available for international stores.
 * 
 * @example
 * ```ts
 * formatCurrency(1500) // "৳১,৫০০.০০"
 * formatCurrency(1500, 'USD', 'en-US') // "$1,500.00"
 * ```
 */

// Platform defaults (Bangladesh market)
const DEFAULT_CURRENCY = 'BDT';
const DEFAULT_LOCALE = 'en-BD';

/**
 * Format a numeric amount as currency.
 * 
 * @param amount - The amount to format (in base units, e.g., dollars or taka)
 * @param currency - ISO 4217 currency code (defaults to BDT)
 * @param locale - BCP 47 locale code (defaults to en-BD)
 * @returns Formatted currency string with symbol and separators
 * 
 * @example
 * ```ts
 * formatCurrency(1500) // "৳১,৫০০.০০"
 * formatCurrency(1500, 'USD', 'en-US') // "$1,500.00"
 * formatCurrency(99.99, 'EUR', 'de-DE') // "99,99 €"
 * ```
 */
export function formatCurrency(
  amount: number,
  currency?: string,
  locale?: string
): string {
  try {
    return new Intl.NumberFormat(locale || DEFAULT_LOCALE, {
      style: 'currency',
      currency: currency || DEFAULT_CURRENCY,
      currencyDisplay: 'symbol',
    }).format(amount);
  } catch (error) {
    console.error('Currency formatting error:', error);
    // Fallback to simple formatting
    return `${currency || DEFAULT_CURRENCY} ${amount.toFixed(2)}`;
  }
}

/**
 * Format currency specifically for a store's settings.
 * 
 * Useful in multi-tenant environments where each store may have different
 * currency and locale preferences.
 * 
 * @param amount - The amount to format
 * @param store - Store object with currency and locale settings
 * @returns Formatted currency string
 * 
 * @example
 * ```ts
 * const store = { currency: 'BDT', locale: 'en-BD' };
 * formatCurrencyForStore(1500, store) // "৳১,৫০০.০০"
 * ```
 */
export function formatCurrencyForStore(
  amount: number,
  store: { currency?: string | null; locale?: string | null }
): string {
  return formatCurrency(
    amount,
    store.currency ?? undefined,
    store.locale ?? undefined
  );
}

/**
 * Parse a currency string back to a number.
 * 
 * Removes currency symbols, commas, and other formatting.
 * Validates the format to prevent invalid numbers like '1.23.45' or '1-2-3'.
 * 
 * @param value - The currency string to parse
 * @returns Numeric value, or 0 if invalid
 * 
 * @example
 * ```ts
 * parseCurrency("৳১,৫০০.০০") // 1500
 * parseCurrency("$1,500.00") // 1500
 * parseCurrency("invalid") // 0
 * parseCurrency("1.23.45") // 0 (invalid: multiple decimals)
 * ```
 */
export function parseCurrency(value: string): number {
  // Remove all non-numeric characters except decimal point and minus
  const cleaned = value.replace(/[^0-9.-]/g, '');
  
  // Validate format: optional minus at start, digits, optional single decimal point with digits
  const validNumberPattern = /^-?\d+(\.\d+)?$/;
  
  if (!validNumberPattern.test(cleaned)) {
    return 0; // Invalid format (multiple decimals, misplaced minus, etc.)
  }
  
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Get currency symbol for a given currency code.
 * 
 * @param currency - ISO 4217 currency code
 * @param locale - BCP 47 locale code
 * @returns Currency symbol string
 * 
 * @example
 * ```ts
 * getCurrencySymbol('BDT') // "৳"
 * getCurrencySymbol('USD') // "$"
 * getCurrencySymbol('EUR') // "€"
 * ```
 */
export function getCurrencySymbol(
  currency?: string,
  locale?: string
): string {
  try {
    const formatted = new Intl.NumberFormat(locale || DEFAULT_LOCALE, {
      style: 'currency',
      currency: currency || DEFAULT_CURRENCY,
      currencyDisplay: 'symbol',
    }).format(0);
    
    // Extract just the symbol by removing digits
    return formatted.replace(/[\d.,\s]/g, '');
  } catch (error) {
    // Fallback symbols for common currencies
    const fallbackSymbols: Record<string, string> = {
      BDT: '৳',
      USD: '$',
      EUR: '€',
      GBP: '£',
      JPY: '¥',
      INR: '₹',
    };
    return fallbackSymbols[currency || DEFAULT_CURRENCY] || currency || DEFAULT_CURRENCY;
  }
}

/**
 * Format a currency amount for compact display (K, M, B suffixes).
 * 
 * @param amount - The amount to format
 * @param currency - ISO 4217 currency code
 * @param locale - BCP 47 locale code
 * @returns Formatted compact string
 * 
 * @example
 * ```ts
 * formatCurrencyCompact(1500) // "৳১.৫K"
 * formatCurrencyCompact(1500000) // "৳১.৫M"
 * formatCurrencyCompact(1500000000) // "৳১.৫B"
 * ```
 */
export function formatCurrencyCompact(
  amount: number,
  currency?: string,
  locale?: string
): string {
  try {
    return new Intl.NumberFormat(locale || DEFAULT_LOCALE, {
      style: 'currency',
      currency: currency || DEFAULT_CURRENCY,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(amount);
  } catch (error) {
    // Fallback to simple K/M/B formatting
    const symbol = getCurrencySymbol(currency, locale);
    if (amount >= 1_000_000_000) {
      return `${symbol}${(amount / 1_000_000_000).toFixed(1)}B`;
    }
    if (amount >= 1_000_000) {
      return `${symbol}${(amount / 1_000_000).toFixed(1)}M`;
    }
    if (amount >= 1_000) {
      return `${symbol}${(amount / 1_000).toFixed(1)}K`;
    }
    return formatCurrency(amount, currency, locale);
  }
}

/**
 * Currency constants for the platform.
 */
export const CURRENCY = {
  DEFAULT: DEFAULT_CURRENCY,
  DEFAULT_LOCALE: DEFAULT_LOCALE,
  SUPPORTED: [
    'BDT', // Bangladeshi Taka (primary)
    'USD', // US Dollar
    'EUR', // Euro
    'GBP', // British Pound
    'INR', // Indian Rupee
    'JPY', // Japanese Yen
  ] as const,
} as const;

/**
 * Type for supported currencies.
 */
export type SupportedCurrency = typeof CURRENCY.SUPPORTED[number];
