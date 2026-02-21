/**
 * Currency Formatting Utilities
 *
 * Centralizes all currency formatting logic for the storefront.
 * Uses CurrencyConfig from storefront types for consistent display.
 */

import type { CurrencyConfig } from './types';

/**
 * Well-known currency configurations keyed by ISO 4217 code.
 * Used as fallback when store doesn't have a full CurrencyConfig.
 */
export const CURRENCY_PRESETS: Record<string, CurrencyConfig> = {
  BDT: {
    code: 'BDT',
    symbol: '৳',
    symbolPosition: 'before',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    decimalPlaces: 2,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    symbolPosition: 'before',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    decimalPlaces: 2,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    symbolPosition: 'before',
    decimalSeparator: ',',
    thousandsSeparator: '.',
    decimalPlaces: 2,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    symbolPosition: 'before',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    decimalPlaces: 2,
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    symbolPosition: 'before',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    decimalPlaces: 0,
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    symbolPosition: 'before',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    decimalPlaces: 2,
  },
  CAD: {
    code: 'CAD',
    symbol: 'CA$',
    symbolPosition: 'before',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    decimalPlaces: 2,
  },
  AUD: {
    code: 'AUD',
    symbol: 'A$',
    symbolPosition: 'before',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    decimalPlaces: 2,
  },
  SAR: {
    code: 'SAR',
    symbol: '﷼',
    symbolPosition: 'after',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    decimalPlaces: 2,
  },
  AED: {
    code: 'AED',
    symbol: 'د.إ',
    symbolPosition: 'after',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    decimalPlaces: 2,
  },
};

/**
 * Get a CurrencyConfig from an ISO currency code.
 * Falls back to BDT if the code is not recognized.
 */
export function getCurrencyConfig(code: string): CurrencyConfig {
  return CURRENCY_PRESETS[code.toUpperCase()] ?? CURRENCY_PRESETS.BDT;
}

/**
 * Format a number with thousands separators and decimal handling.
 */
function formatNumber(
  amount: number,
  decimalPlaces: number,
  decimalSeparator: string,
  thousandsSeparator: string,
): string {
  const fixed = amount.toFixed(decimalPlaces);
  const [intPart, decPart] = fixed.split('.');

  // Add thousands separators
  const formatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thousandsSeparator);

  if (decimalPlaces === 0 || !decPart) {
    return formatted;
  }
  return `${formatted}${decimalSeparator}${decPart}`;
}

/**
 * Format a price using a CurrencyConfig.
 *
 * @example
 * formatPrice(1234.5, getCurrencyConfig('USD'))  // "$1,234.50"
 * formatPrice(1234.5, getCurrencyConfig('BDT'))  // "৳1,234.50"
 * formatPrice(1234.5, getCurrencyConfig('EUR'))  // "€1.234,50"
 */
export function formatPrice(amount: number, config: CurrencyConfig): string {
  const formattedNumber = formatNumber(
    amount,
    config.decimalPlaces,
    config.decimalSeparator,
    config.thousandsSeparator,
  );

  if (config.symbolPosition === 'after') {
    return `${formattedNumber}${config.symbol}`;
  }

  return `${config.symbol}${formattedNumber}`;
}
