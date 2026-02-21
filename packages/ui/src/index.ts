/**
 * @stormcom/ui - Shared UI primitives
 *
 * This package will contain shadcn-ui primitives shared between
 * the dashboard and storefront zones. Currently a stub — components
 * will be migrated here incrementally from src/components/ui/.
 *
 * Migration plan:
 * 1. Copy component from src/components/ui/ to packages/ui/src/
 * 2. Re-export from this barrel file
 * 3. Update imports in both zones
 * 4. Remove the original copy once both zones use this package
 *
 * @see docs/architecture/ZONE_OWNERSHIP.md (shared packages section)
 */

// Re-export the cn utility (Tailwind class merging)
export { cn } from "./utils";
