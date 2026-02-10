/**
 * Cached Session Helper
 * 
 * Uses React's cache() function to deduplicate getServerSession calls
 * within a single request. This prevents multiple database queries
 * when multiple components/functions need session data.
 * 
 * @module lib/get-session
 * 
 * @example
 * ```tsx
 * // In a Server Component or Route Handler
 * import { getSession, getSessionUser } from '@/lib/get-session';
 * 
 * // Get full session
 * const session = await getSession();
 * 
 * // Get just the user (returns null if not authenticated)
 * const user = await getSessionUser();
 * ```
 */

import { cache } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "./auth";

/**
 * Get the current session - cached per request
 * 
 * This function wraps getServerSession with React's cache() to ensure
 * that multiple calls within the same request only result in one
 * session lookup.
 * 
 * @returns Session object or null if not authenticated
 */
export const getSession = cache(async () => {
  return await getServerSession(authOptions);
});

/**
 * Get the current session user - cached per request
 * 
 * Returns the user object from the session if authenticated,
 * or null if not authenticated.
 * 
 * @returns User object with id, email, permissions, etc. or null
 */
export const getSessionUser = cache(async () => {
  const session = await getSession();
  return session?.user ?? null;
});

/**
 * Check if the current user is authenticated - cached per request
 * 
 * @returns true if authenticated, false otherwise
 */
export const isAuthenticated = cache(async () => {
  const session = await getSession();
  return !!session?.user?.id;
});

/**
 * Get the current user's permissions - cached per request
 * 
 * @returns Array of permission strings, or empty array if not authenticated
 */
export const getUserPermissions = cache(async () => {
  const user = await getSessionUser();
  return user?.permissions ?? [];
});

/**
 * Check if current user has a specific permission - cached per request
 * 
 * @param permission - The permission to check
 * @returns true if user has the permission, false otherwise
 */
export async function hasPermission(permission: string): Promise<boolean> {
  const permissions = await getUserPermissions();
  
  // Super admins have all permissions
  if (permissions.includes('*')) {
    return true;
  }
  
  return permissions.includes(permission);
}

/**
 * Get the current user's store ID from session - cached per request
 * 
 * @returns Store ID or undefined if not set
 */
export const getSessionStoreId = cache(async () => {
  const user = await getSessionUser();
  return user?.storeId;
});

/**
 * Get the current user's organization ID from session - cached per request
 * 
 * @returns Organization ID or undefined if not set
 */
export const getSessionOrganizationId = cache(async () => {
  const user = await getSessionUser();
  return user?.organizationId;
});

