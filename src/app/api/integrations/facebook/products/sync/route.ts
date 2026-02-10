/**
 * Product Sync Route
 * 
 * Handles product synchronization to Facebook catalog.
 * 
 * @route POST /api/integrations/facebook/products/sync
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getProductSyncService } from '@/lib/integrations/facebook/product-sync-service';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { productIds, syncAll = false } = body;

    // Get user's store
    const membership = await prisma.Membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
      },
      include: {
        organization: {
          include: {
            store: true,
          },
        },
      },
    });

    if (!membership?.Organization?.Store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const storeId = membership.Organization.Store.id;

    // Get product sync service
    const syncService = await getProductSyncService(storeId);

    if (!syncService) {
      return NextResponse.json(
        { error: 'Facebook integration not found or inactive. Please connect your Facebook Page first.' },
        { status: 404 }
      );
    }

    // Perform sync
    let result;
    if (syncAll) {
      result = await syncService.syncAllProducts(storeId);
    } else if (productIds && Array.isArray(productIds) && productIds.length > 0) {
      result = await syncService.syncProductsBatch(productIds);
    } else {
      return NextResponse.json(
        { error: 'Either productIds or syncAll must be provided' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('Product sync error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to sync products' },
      { status: 500 }
    );
  }
}

