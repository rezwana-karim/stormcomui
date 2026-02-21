/**
 * @stormcom/shared - Zone definitions and constants
 *
 * Defines zone identifiers, asset prefixes, and environment variable
 * contracts for the multi-zone architecture.
 *
 * @see docs/architecture/ZONE_OWNERSHIP.md
 * @see docs/architecture/DECISIONS.md (ADR-005)
 */

// ─── Zone Identifiers ────────────────────────────────────────────────────────

export const ZONE_DASHBOARD = "dashboard" as const;
export const ZONE_STOREFRONT = "storefront" as const;

export type ZoneId = typeof ZONE_DASHBOARD | typeof ZONE_STOREFRONT;

// ─── Asset Prefixes ──────────────────────────────────────────────────────────

/**
 * Asset prefix for the storefront zone.
 * All storefront JS/CSS bundles are served under this prefix to avoid
 * collisions with the dashboard zone's default `/_next/` path.
 *
 * Dashboard zone must rewrite `/sf/_next/*` → storefront zone.
 *
 * @see docs/architecture/DECISIONS.md (ADR-005)
 */
export const STOREFRONT_ASSET_PREFIX = "/sf" as const;

/**
 * Dashboard zone has no asset prefix (uses default `/_next/` path).
 */
export const DASHBOARD_ASSET_PREFIX = "" as const;

// ─── Environment Variable Names ──────────────────────────────────────────────

/**
 * Well-known environment variable names used across zones.
 * Using constants prevents typos and makes grep easier.
 */
export const ENV = {
  /** Public domain shared between zones (e.g., "codestormhub.live") */
  APP_DOMAIN: "NEXT_PUBLIC_APP_DOMAIN",
  /** Storefront zone origin (e.g., "https://storefront.codestormhub.live") */
  STOREFRONT_URL: "STOREFRONT_URL",
  /** Dashboard zone origin (e.g., "https://codestormhub.live") */
  DASHBOARD_URL: "NEXT_PUBLIC_DASHBOARD_URL",
  /** Database URL — owned by dashboard zone */
  DATABASE_URL: "DATABASE_URL",
} as const;

// ─── Platform Domains ────────────────────────────────────────────────────────

/**
 * Known platform domains.
 * Any domain NOT in this list is treated as a custom (merchant-owned) domain.
 */
export const PLATFORM_DOMAINS = [
  "localhost",
  "codestormhub.live",
  "vercel.app",
] as const;

/**
 * Check if a hostname is a platform domain (or subdomain thereof).
 */
export function isPlatformDomain(hostname: string): boolean {
  const host = hostname.split(":")[0];
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    PLATFORM_DOMAINS.some(
      (domain) => host === domain || host.endsWith("." + domain)
    )
  );
}

// ─── Multi-Zone Server Actions ───────────────────────────────────────────────

/**
 * Origins that should be added to `serverActions.allowedOrigins`
 * in the storefront zone's next.config.ts to allow cross-zone
 * Server Action calls (if any).
 *
 * @example
 * // apps/storefront/next.config.ts
 * experimental: {
 *   serverActions: {
 *     allowedOrigins: getAllowedOrigins(process.env.NEXT_PUBLIC_APP_DOMAIN),
 *   },
 * }
 */
export function getAllowedOrigins(appDomain?: string): string[] {
  const origins: string[] = [];
  if (appDomain) {
    origins.push(appDomain);
    origins.push(`*.${appDomain}`);
  }
  return origins;
}
