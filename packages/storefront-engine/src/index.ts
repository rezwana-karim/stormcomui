/**
 * @stormcom/storefront-engine - Storefront configuration engine
 *
 * Contains the storefront config types, validation schemas, theme
 * system, and section registry. Shared between:
 * - Dashboard zone: Visual editor (read + write config)
 * - Storefront zone: Renderer (read config, apply theme)
 *
 * MIGRATION NOTE: This package is a stub. The actual implementations
 * currently live in:
 * - src/lib/storefront/types.ts
 * - src/lib/storefront/schema.ts
 * - src/lib/storefront/theme-css.ts
 * - src/lib/storefront/theme-catalog.ts
 * - src/lib/storefront/section-registry.ts
 * - src/lib/storefront/defaults.ts
 * - src/lib/storefront/validation.ts
 *
 * These will be migrated here incrementally. For now, the dashboard
 * zone continues to use the local copies.
 *
 * @see docs/architecture/ZONE_OWNERSHIP.md (shared packages section)
 */

// Stub exports — will be replaced with actual implementations
export const STOREFRONT_ENGINE_VERSION = "0.1.0" as const;

/**
 * Placeholder: will re-export from src/types.ts once migrated
 */
export type StorefrontConfig = Record<string, unknown>;

/**
 * Placeholder: will re-export from src/schema.ts once migrated
 */
export function validateConfig(_config: unknown): { valid: boolean; errors: string[] } {
  return { valid: true, errors: [] };
}
