/**
 * Query Helpers - Reusable Database Query Patterns
 * 
 * This module provides cached, reusable query helpers for common
 * database access patterns with proper multi-tenancy filtering.
 * 
 * Uses React cache() for request-level memoization as recommended by Next.js 16.
 * 
 * Note: For store queries with persistent caching, use cached-queries.ts which
 * provides both React cache() and unstable_cache() with cache tags.
 */

import { cache } from 'react';
import { prisma } from '@/lib/prisma';
import { getCachedUserId } from '@/lib/cached-session';
import 'server-only';

/**
 * Get user by ID with caching
 * Includes relationships commonly needed across the app
 */
export const getUserById = cache(async (userId: string) => {
  return prisma.User.findUnique({
    where: { id: userId },
    include: {
      Membership: {
        include: {
          Organization: {
            include: {
              Store: true,
            },
          },
        },
      },
      StoreStaff: {
        where: {
          isActive: true,
        },
        include: {
          Store: true,
        },
      },
    },
  });
});

/**
 * Get store by ID with caching (request-level only)
 * Includes organization relationship
 * 
 * Note: For persistent caching with revalidation, use getStoreBySlug from cached-queries.ts
 */
export const getStoreById = cache(async (storeId: string) => {
  return prisma.Store.findUnique({
    where: { id: storeId },
    include: {
      Organization: true,
    },
  });
});

/**
 * Get organization by ID with caching
 * Includes store relationship
 */
export const getOrganizationById = cache(async (orgId: string) => {
  return prisma.Organization.findUnique({
    where: { id: orgId },
    include: {
      Store: true,
    },
  });
});

/**
 * Check if user has access to store
 * Returns true if user is super admin, store staff, or member of owning organization
 * 
 * Optimized with parallel queries for better performance
 */
export const checkStoreAccess = cache(async (storeId: string, userId?: string) => {
  const currentUserId = userId ?? await getCachedUserId();
  
  if (!currentUserId) {
    return false;
  }

  // Run all checks in parallel for better performance
  const [user, storeStaff, membership] = await Promise.all([
    // Check if user is super admin
    prisma.User.findUnique({
      where: { id: currentUserId },
      select: { isSuperAdmin: true },
    }),
    // Check if user is store staff
    prisma.StoreStaff.findFirst({
      where: {
        userId: currentUserId,
        storeId,
        isActive: true,
      },
    }),
    // Check if user is member of organization that owns this store
    prisma.Membership.findFirst({
      where: {
        userId: currentUserId,
        Organization: {
          Store: {
            id: storeId,
          },
        },
      },
    }),
  ]);

  return user?.isSuperAdmin || !!storeStaff || !!membership;
});

/**
 * Get user's default membership
 * Returns the first (oldest) membership for the user
 */
export const getUserDefaultMembership = cache(async (userId?: string) => {
  const currentUserId = userId ?? await getCachedUserId();
  
  if (!currentUserId) {
    return null;
  }

  return prisma.Membership.findFirst({
    where: {
      userId: currentUserId,
    },
    include: {
      Organization: {
        include: {
          Store: true,
        },
      },
    },
    orderBy: {
      createdAt: 'asc',
    },
  });
});

/**
 * Get all memberships for a user with caching
 */
export const getUserMemberships = cache(async (userId?: string) => {
  const currentUserId = userId ?? await getCachedUserId();
  
  if (!currentUserId) {
    return [];
  }

  return prisma.Membership.findMany({
    where: {
      userId: currentUserId,
    },
    include: {
      Organization: {
        include: {
          Store: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
});

/**
 * Get user's active store staff assignments with caching
 */
export const getUserStoreStaff = cache(async (userId?: string) => {
  const currentUserId = userId ?? await getCachedUserId();
  
  if (!currentUserId) {
    return [];
  }

  return prisma.StoreStaff.findMany({
    where: {
      userId: currentUserId,
      isActive: true,
    },
    include: {
      Store: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
});

