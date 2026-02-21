/**
 * @stormcom/shared - Route pattern constants
 *
 * Canonical path patterns used by both zones and the proxy
 * for routing decisions.
 *
 * @see docs/architecture/ROUTING_CONTRACTS.md
 */

// ─── Storefront Route Patterns ───────────────────────────────────────────────

/** Base path for all storefront routes */
export const STORE_BASE = "/store" as const;

/** Build a storefront path: /store/[slug]/... */
export function storeRoute(slug: string, path = ""): string {
  const cleanPath = path.startsWith("/") ? path : path ? `/${path}` : "";
  return `${STORE_BASE}/${slug}${cleanPath}`;
}

/** Store-not-found fallback page */
export const STORE_NOT_FOUND = "/store-not-found" as const;

// ─── Dashboard Route Patterns ────────────────────────────────────────────────

/** Base path for dashboard */
export const DASHBOARD_BASE = "/dashboard" as const;

/** Build a dashboard path: /dashboard/... */
export function dashboardRoute(path = ""): string {
  const cleanPath = path.startsWith("/") ? path : path ? `/${path}` : "";
  return `${DASHBOARD_BASE}${cleanPath}`;
}

// ─── Protected Paths ─────────────────────────────────────────────────────────

/**
 * Paths that require authentication.
 * The proxy checks these prefixes and redirects to /login if no token.
 */
export const PROTECTED_PATH_PREFIXES = [
  "/dashboard",
  "/settings",
  "/team",
  "/projects",
  "/products",
] as const;

/** Check if a pathname requires authentication */
export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATH_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
}

// ─── Auth Routes ─────────────────────────────────────────────────────────────

export const LOGIN_PATH = "/login" as const;
export const SIGNUP_PATH = "/signup" as const;
export const VERIFY_EMAIL_PATH = "/verify-email" as const;

// ─── Paths to Skip for Subdomain Routing ─────────────────────────────────────

/**
 * Path prefixes that should NOT be rewritten by subdomain routing.
 * These always stay in the dashboard zone.
 */
export const SUBDOMAIN_SKIP_PREFIXES = [
  "/dashboard",
  "/settings",
  "/team",
  "/projects",
  "/products",
  "/onboarding",
  "/api",
  "/login",
  "/signup",
  "/verify-email",
  "/_next",
  "/favicon",
  "/checkout",
  "/store-not-found",
] as const;

/**
 * Static file extensions that should skip subdomain routing.
 */
export const STATIC_FILE_EXTENSIONS = [
  "js", "css", "png", "jpg", "jpeg", "gif", "svg", "ico",
  "woff", "woff2", "ttf", "eot", "webp", "avif",
  "json", "xml", "txt", "map", "webmanifest", "pdf",
] as const;

/**
 * Check if a path should skip subdomain routing.
 */
export function shouldSkipSubdomainPath(pathname: string): boolean {
  // Check prefix matches
  if (SUBDOMAIN_SKIP_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }

  // Check static file extensions
  const extension = pathname.split(".").pop()?.toLowerCase();
  if (extension && (STATIC_FILE_EXTENSIONS as readonly string[]).includes(extension)) {
    return true;
  }

  return false;
}
