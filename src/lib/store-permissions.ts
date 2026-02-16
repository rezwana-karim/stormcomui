/**
 * Store Permission Utilities
 * 
 * Centralized permission checking for store-related API endpoints.
 * Reduces code duplication and ensures consistent permission logic.
 */

import prisma from '@/lib/prisma';
import { Role } from '@prisma/client';

export interface StorePermissionResult {
  hasAccess: boolean;
  canPublish: boolean;
  role?: Role;
  isOrgMember: boolean;
  isStaff: boolean;
}

/**
 * Check user's permissions for a specific store
 * 
 * @param userId - User ID to check permissions for
 * @param storeId - Store ID to check permissions on
 * @returns Permission details including access levels
 */
export async function checkStorePermissions(
  userId: string,
  storeId: string
): Promise<StorePermissionResult> {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: {
      organization: {
        include: {
          memberships: {
            where: {
              userId,
            },
          },
        },
      },
      staff: {
        where: {
          userId,
          isActive: true,
        },
      },
    },
  });

  if (!store) {
    return {
      hasAccess: false,
      canPublish: false,
      isOrgMember: false,
      isStaff: false,
    };
  }

  // Check organization membership
  if (store.organization.memberships.length > 0) {
    const membership = store.organization.memberships[0];
    const isOwnerOrAdmin = membership.role === 'OWNER' || membership.role === 'ADMIN';
    
    return {
      hasAccess: true,
      canPublish: isOwnerOrAdmin,
      role: membership.role,
      isOrgMember: true,
      isStaff: false,
    };
  }

  // Check store staff membership
  if (store.staff.length > 0) {
    const staffMember = store.staff[0];
    const canManage = staffMember.role === 'STORE_ADMIN' || 
                      staffMember.role === 'CONTENT_MANAGER';
    
    return {
      hasAccess: canManage,
      canPublish: false, // Staff cannot publish, only org owners/admins
      role: staffMember.role ?? undefined,
      isOrgMember: false,
      isStaff: true,
    };
  }

  return {
    hasAccess: false,
    canPublish: false,
    isOrgMember: false,
    isStaff: false,
  };
}

/**
 * Simple check if user has any access to store (for draft management)
 */
export async function canManageStoreDraft(
  userId: string,
  storeId: string
): Promise<boolean> {
  const permissions = await checkStorePermissions(userId, storeId);
  return permissions.hasAccess;
}

/**
 * Check if user can publish to live storefront (org owners/admins only)
 */
export async function canPublishStore(
  userId: string,
  storeId: string
): Promise<boolean> {
  const permissions = await checkStorePermissions(userId, storeId);
  return permissions.canPublish;
}

/**
 * Check if user can manage store media (with store-level isolation)
 * For media APIs, we need storeId to enforce per-store quotas and access
 */
export async function canManageStoreMedia(
  userId: string,
  storeId: string
): Promise<boolean> {
  const permissions = await checkStorePermissions(userId, storeId);
  return permissions.hasAccess;
}
