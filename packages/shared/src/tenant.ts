/**
 * @stormcom/shared - Tenant context contract
 *
 * Defines the TenantContext shape that both zones use to carry
 * per-request store identity. This is the single source of truth
 * for what a "resolved tenant" looks like.
 *
 * @see docs/architecture/ZONE_OWNERSHIP.md
 */

/**
 * Currency configuration for a store.
 * Determines how prices are formatted in the storefront.
 */
export interface CurrencyConfig {
  /** ISO 4217 code (e.g., "BDT", "USD", "EUR") */
  code: string;
  /** Display symbol (e.g., "৳", "$", "€") */
  symbol: string;
  /** Symbol placement: before or after the amount */
  position: "before" | "after";
  /** Decimal places (typically 0 for BDT, 2 for USD) */
  decimals: number;
  /** Thousands separator (e.g., ",") */
  thousandsSeparator: string;
  /** Decimal separator (e.g., ".") */
  decimalSeparator: string;
}

/**
 * Resolved tenant context for a storefront request.
 *
 * This is the minimal shape that storefront components and layouts
 * need to render a store. It MUST be populated at the layout level
 * and provided via React Context.
 */
export interface TenantContext {
  /** Store CUID */
  storeId: string;
  /** URL-safe slug */
  slug: string;
  /** Display name */
  name: string;
  /** Logo URL (may be null if not configured) */
  logoUrl: string | null;
  /** Whether the store was accessed via subdomain */
  isSubdomainAccess: boolean;
  /**
   * URL prefix for store-internal links:
   * - `""` when accessed via subdomain (links render as /products)
   * - `"/store/{slug}"` when accessed via direct path
   */
  urlPrefix: string;
  /** Store currency configuration */
  currency: CurrencyConfig;
}

/**
 * Default currency configuration (BDT — Bangladesh Taka)
 * Used when a store doesn't have explicit currency settings.
 */
export const DEFAULT_CURRENCY: CurrencyConfig = {
  code: "BDT",
  symbol: "৳",
  position: "before",
  decimals: 0,
  thousandsSeparator: ",",
  decimalSeparator: ".",
};

/**
 * Create a URL prefix based on access mode and slug.
 */
export function createUrlPrefix(
  isSubdomainAccess: boolean,
  slug: string
): string {
  return isSubdomainAccess ? "" : `/store/${slug}`;
}

/**
 * Format a price using the given currency config.
 */
export function formatPrice(
  amount: number,
  currency: CurrencyConfig = DEFAULT_CURRENCY
): string {
  const formatted = amount.toFixed(currency.decimals);
  const [intPart, decPart] = formatted.split(".");

  // Add thousands separator
  const withThousands = intPart.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    currency.thousandsSeparator
  );

  const number = decPart
    ? `${withThousands}${currency.decimalSeparator}${decPart}`
    : withThousands;

  return currency.position === "before"
    ? `${currency.symbol}${number}`
    : `${number}${currency.symbol}`;
}
