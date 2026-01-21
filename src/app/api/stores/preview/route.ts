// src/app/api/stores/preview/route.ts
import { NextRequest } from 'next/server';
import { createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { getCurrentStoreId } from '@/lib/get-current-user';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

/**
 * GET /api/stores/preview
 * Get the current user's store for template preview
 * This endpoint uses the same store selection logic as the dashboard (cookie-based)
 * and doesn't require specific permissions - any authenticated user can preview their store
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    // Get the user's current store (respects cookie selection)
    const storeId = await getCurrentStoreId();
    
    if (!storeId) {
      // User doesn't have any store - return empty but successful response
      return createSuccessResponse({ store: null });
    }

    // Fetch minimal store details needed for preview
    const store = await prisma.store.findUnique({
      where: { 
        id: storeId,
        deletedAt: null,
      },
      select: {
        id: true,
        slug: true,
        name: true,
      },
    });

    if (!store) {
      return createSuccessResponse({ store: null });
    }

    return createSuccessResponse({ store });
  } catch (error) {
    console.error('Error fetching preview store:', error);
    return createErrorResponse('Failed to fetch store for preview', 500);
  }
}
