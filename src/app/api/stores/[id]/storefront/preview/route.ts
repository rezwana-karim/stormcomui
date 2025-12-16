/**
 * Storefront Preview API
 * 
 * Preview draft configuration without publishing.
 * Returns draft if exists, otherwise returns published config.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { parseStorefrontConfig } from '@/lib/storefront/defaults';

/**
 * Check if user has permission to view store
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
  
  // Check if user is store staff (any role can preview)
  const storeStaff = await prisma.storeStaff.findFirst({
    where: {
      userId,
      storeId,
      isActive: true,
      role: { in: ['STORE_ADMIN', 'CONTENT_MANAGER'] },
    },
  });
  
  return !!storeStaff;
}

/**
 * GET /api/stores/[id]/storefront/preview
 * Preview draft configuration (with fallback to published)
 */
export async function GET(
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
    
    // Verify store exists
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        slug: true,
        subdomain: true,
        storefrontConfig: true,
        configVersion: true,
      },
    });
    
    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }
    
    // Check permission
    const hasPermission = await checkStorePermission(session.user.id, storeId);
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to preview this store' },
        { status: 403 }
      );
    }
    
    // Try to get latest draft
    const latestDraft = await prisma.storefrontDraft.findFirst({
      where: {
        storeId,
        status: 'DRAFT',
      },
      orderBy: {
        updatedAt: 'desc',
      },
      select: {
        id: true,
        configJson: true,
        version: true,
        updatedAt: true,
        createdBy: true,
        description: true,
      },
    });
    
    if (latestDraft) {
      // Return draft for preview
      const config = parseStorefrontConfig(latestDraft.configJson);
      return NextResponse.json({
        store: {
          id: store.id,
          name: store.name,
          slug: store.slug,
          subdomain: store.subdomain,
        },
        config,
        preview: {
          isDraft: true,
          draftId: latestDraft.id,
          version: latestDraft.version,
          updatedAt: latestDraft.updatedAt,
          createdBy: latestDraft.createdBy,
          description: latestDraft.description,
        },
      });
    }
    
    // No draft, return published config
    const config = parseStorefrontConfig(store.storefrontConfig);
    return NextResponse.json({
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        subdomain: store.subdomain,
      },
      config,
      preview: {
        isDraft: false,
        configVersion: store.configVersion,
      },
    });
    
  } catch (error) {
    console.error('Error fetching preview:', error);
    return NextResponse.json(
      { error: 'Failed to fetch preview configuration' },
      { status: 500 }
    );
  }
}
