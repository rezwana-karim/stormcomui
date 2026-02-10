/**
 * Cached Session Management (compatibility layer)
 *
 * This module provides cached session helpers by delegating to the
 * canonical implementation in `src/lib/get-session.ts`.
 *
 * The `get-session` module already implements React's `cache()` for
 * request-level memoization as recommended by Next.js 16, along with
 * additional helpers (`getSessionUser`, `getUserPermissions`, etc.).
 *
 * This file exists as a thin wrapper to:
 * - Preserve backwards-compatible imports from `@/lib/cached-session`
 * - Provide naming aliases (`getCachedSession`, `getCachedUserId`)
 * while keeping a single source of truth for session logic.
 */

import 'server-only';
import {
  getSession,
  getSessionUser,
  isAuthenticated as baseIsAuthenticated,
} from '@/lib/get-session';

/**
 * Get current session (cached)
 *
 * Alias for `getSession` from `@/lib/get-session`, which already
 * applies React cache() for request-level caching.
 *
 * @returns Session object or null if not authenticated
 */
export const getCachedSession = getSession;

/**
 * Get current user ID from cached session
 * Convenience helper for the most common use case.
 *
 * This delegates to `getSessionUser()` in `@/lib/get-session`, so it
 * benefits from the same caching and session logic.
 *
 * @returns User ID or null if not authenticated
 */
export async function getCachedUserId(): Promise<string | null> {
  const user = await getSessionUser();
  return user?.id ?? null;
}

/**
 * Check if user is authenticated (cached)
 *
 * Alias for `isAuthenticated` from `@/lib/get-session`.
 *
 * @returns true if user has valid session
 */
export const isAuthenticated = baseIsAuthenticated;

