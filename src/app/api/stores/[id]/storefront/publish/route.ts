/**
 * Storefront Publish API
 * 
 * Publish draft configuration to live storefront.
 * This is an atomic operation that updates the published config and marks draft as published.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { StorefrontCache } from '@/lib/storefront-cache';

/**
 * Check if user has permission to manage store
 */
async function checkStorePermission(userId: string, storeId: string): Promise<boolean> {
  // Check if user is owner via organization membership
  const ownerMembership = await prisma.membership.findFirst({
    where: {
      userId,
      role: 'OWNER',
      organization: {
        store: { id: storeId }
      }
    },
  });
  
  if (ownerMembership) return true;
  
  // Check if user is store admin (CONTENT_MANAGER cannot publish, only draft)
  const storeStaff = await prisma.storeStaff.findFirst({
    where: {
      userId,
      storeId,
      isActive: true,
      role: 'STORE_ADMIN', // Only STORE_ADMIN can publish
    },
  });
  
  return !!storeStaff;
}

/**
 * Check and enforce rate limiting
 */
async function checkRateLimit(
  userId: string, 
  endpoint: string, 
  maxRequests: number = 10, 
  windowMs: number = 60000
): Promise<boolean> {
  const now = new Date();
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  
  // Try to get or create rate limit record
  const rateLimit = await prisma.rateLimit.upsert({
    where: {
      identifier_endpoint_windowStart: {
        identifier: userId,
        endpoint,
        windowStart,
      },
    },
    create: {
      identifier: userId,
      endpoint,
      windowStart,
      requestCount: 1,
    },
    update: {
      requestCount: { increment: 1 },
      lastRequest: now,
    },
  });
  
  // Check if limit exceeded
  if (rateLimit.requestCount > maxRequests) {
    return false;
  }
  
  return true;
}

/**
 * Create audit log entry
 */
async function createAuditLog(
  userId: string,
  storeId: string,
  action: string,
  entityId: string,
  changes?: string
) {
  await prisma.auditLog.create({
    data: {
      userId,
      storeId,
      action,
      entityType: 'StorefrontDraft',
      entityId,
      endpoint: '/api/stores/[id]/storefront/publish',
      method: 'POST',
      ipAddress: '127.0.0.1', // TODO: Get from request headers
      changes,
    },
  });
}

/**
 * POST /api/stores/[id]/storefront/publish
 * Publish draft configuration to live storefront
 */
export async function POST(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const storeId = params.id;
    const userId = session.user.id;
    
    // Rate limiting: 10 publishes per minute (publishing is expensive)
    const allowed = await checkRateLimit(userId, '/api/stores/[id]/storefront/publish', 10, 60000);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }
    
    // Verify store exists
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });
    
    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }
    
    // Check permission (OWNER or STORE_ADMIN only)
    const hasPermission = await checkStorePermission(userId, storeId);
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to publish this storefront. Only store owners and admins can publish.' },
        { status: 403 }
      );
    }
    
    // Get latest draft
    const latestDraft = await prisma.storefrontDraft.findFirst({
      where: {
        storeId,
        status: 'DRAFT',
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });
    
    if (!latestDraft) {
      return NextResponse.json(
        { error: 'No draft found to publish' },
        { status: 404 }
      );
    }
    
    // Atomic transaction: Update store config + mark draft as published
    const result = await prisma.$transaction(async (tx) => {
      // Update store with draft configuration
      const updatedStore = await tx.store.update({
        where: { id: storeId },
        data: {
          storefrontConfig: latestDraft.configJson,
          // Increment version if configVersion tracking is implemented
          configVersion: store.configVersion + 1,
        },
      });
      
      // Mark draft as published
      const publishedDraft = await tx.storefrontDraft.update({
        where: { id: latestDraft.id },
        data: {
          status: 'PUBLISHED',
          publishedBy: userId,
          publishedAt: new Date(),
        },
      });
      
      return { updatedStore, publishedDraft };
    });
    
    // Create audit log
    await createAuditLog(
      userId,
      storeId,
      'UPDATE',
      latestDraft.id,
      JSON.stringify({ 
        action: 'storefront_published', 
        draftVersion: latestDraft.version,
        newConfigVersion: result.updatedStore.configVersion 
      })
    );
    
    // Invalidate Redis cache
    try {
      await StorefrontCache.invalidate(
        storeId,
        store.slug,
        store.subdomain
      );
    } catch (cacheError) {
      console.warn('Redis cache invalidation failed (non-critical):', cacheError);
    }
    
    // Revalidate Next.js cache using revalidatePath (simpler than tag-based)
    // Note: Next.js 16 revalidateTag requires profile parameter
    try {
      const { revalidatePath } = await import('next/cache');
      revalidatePath(`/store/${store.slug}`);
      revalidatePath(`/dashboard/stores/${storeId}/appearance`);
    } catch (revalidateError) {
      console.warn('Next.js cache revalidation failed (non-critical):', revalidateError);
      // Continue execution - cache will expire naturally
    }
    
    // Warm cache with updated config (optional, helps first visitor)
    try {
      await StorefrontCache.warmAfterPublish(storeId);
    } catch (warmError) {
      console.warn('Cache warming failed (non-critical):', warmError);
    }
    
    return NextResponse.json({
      success: true,
      message: 'Storefront published successfully',
      publishedAt: result.publishedDraft.publishedAt,
      configVersion: result.updatedStore.configVersion,
    });
    
  } catch (error) {
    console.error('Error publishing storefront:', error);
    return NextResponse.json(
      { error: 'Failed to publish storefront configuration' },
      { status: 500 }
    );
  }
}
