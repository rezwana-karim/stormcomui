/**
 * CrossZoneLink — Safe cross-zone navigation component
 *
 * In Next.js multi-zones, `<Link>` components use client-side navigation
 * which ONLY works within the same zone. Navigating across zones requires
 * a full-page navigation via a regular `<a>` tag.
 *
 * This component makes it explicit and safe:
 * - Dashboard → Storefront: full page nav (different zone)
 * - Storefront → Dashboard: full page nav (different zone)
 * - Same zone: use `<Link>` instead (this component is NOT needed)
 *
 * @example
 * // From dashboard, link to a store page
 * <CrossZoneLink href="/store/my-shop" className="btn">
 *   Visit Store
 * </CrossZoneLink>
 *
 * @see docs/architecture/ROUTING_CONTRACTS.md
 * @see https://nextjs.org/docs/app/building-your-application/deploying/multi-zones
 */
import React from "react";

export interface CrossZoneLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  /** The cross-zone URL path (e.g., "/store/my-shop") */
  href: string;
  /** Optional: override the base URL for the target zone */
  baseUrl?: string;
  children: React.ReactNode;
}

/**
 * A regular `<a>` tag wrapper for cross-zone navigation.
 *
 * Uses full-page navigation instead of Next.js client-side routing
 * because multi-zone apps are separate Next.js builds that don't
 * share a router instance.
 */
export function CrossZoneLink({
  href,
  baseUrl,
  children,
  ...anchorProps
}: CrossZoneLinkProps) {
  const resolvedHref = baseUrl ? `${baseUrl}${href}` : href;

  return (
    <a href={resolvedHref} {...anchorProps}>
      {children}
    </a>
  );
}

// ─── Route Classification Helpers ────────────────────────────────────────────

const STOREFRONT_PREFIXES = ["/store/", "/checkout/", "/track/"] as const;
const DASHBOARD_PREFIXES = [
  "/dashboard/",
  "/admin/",
  "/settings/",
  "/team/",
  "/projects/",
  "/onboarding/",
] as const;

/**
 * Check if a path belongs to the storefront zone.
 */
export function isStorefrontPath(path: string): boolean {
  return STOREFRONT_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/**
 * Check if a path belongs to the dashboard zone.
 */
export function isDashboardPath(path: string): boolean {
  return DASHBOARD_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/**
 * Determine if navigation between two paths requires cross-zone navigation.
 *
 * @returns true if the paths are in different zones (requires <a> tag)
 * @returns false if the paths are in the same zone (can use <Link>)
 */
export function isCrossZoneNavigation(from: string, to: string): boolean {
  const fromIsStorefront = isStorefrontPath(from);
  const toIsStorefront = isStorefrontPath(to);
  const fromIsDashboard = isDashboardPath(from);
  const toIsDashboard = isDashboardPath(to);

  // If both are in the same zone, it's NOT cross-zone
  if (fromIsStorefront && toIsStorefront) return false;
  if (fromIsDashboard && toIsDashboard) return false;

  // If one is storefront and other is dashboard, it IS cross-zone
  if (
    (fromIsStorefront && toIsDashboard) ||
    (fromIsDashboard && toIsStorefront)
  ) {
    return true;
  }

  // Unknown paths — treat as same-zone (safe fallback)
  return false;
}
