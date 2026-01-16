// src/app/api/stores/[id]/bkash-settings/test/route.ts
// Test bKash API connection for a store

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { bkashService } from '@/lib/services/bkash.service';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// POST: Test bKash connection
export const POST = apiHandler(
  { permission: 'store:settings:read' },
  async (request: NextRequest, context) => {
    const { id: storeId } = await (context as RouteContext).params;

    // Verify store exists
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true, name: true, bkashEnabled: true },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    // Check if bKash is configured for this store
    const isConfigured = await bkashService.isConfiguredForStore(storeId);
    
    if (!isConfigured) {
      return createSuccessResponse({
        success: false,
        message: 'bKash is not configured for this store. Please add your credentials first.',
        configured: false,
      });
    }

    try {
      // Try to get an auth token - this validates the credentials
      const startTime = Date.now();
      await bkashService.getAuthToken(storeId);
      const responseTime = Date.now() - startTime;

      return createSuccessResponse({
        success: true,
        message: 'bKash connection successful! Your credentials are valid.',
        configured: true,
        responseTime: `${responseTime}ms`,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      return createSuccessResponse({
        success: false,
        message: `bKash connection failed: ${errorMessage}`,
        configured: true,
        error: errorMessage,
        timestamp: new Date().toISOString(),
      });
    }
  }
);
