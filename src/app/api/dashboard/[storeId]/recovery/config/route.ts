/**
 * Vendor Recovery Configuration API
 * 
 * Manages recovery settings for vendors.
 * 
 * @module api/dashboard/[storeId]/recovery/config/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { z } from 'zod';

// ============================================================================
// Type Definitions
// ============================================================================

interface RouteContext {
  params: Promise<{
    storeId: string;
  }>;
}

// ============================================================================
// Validation Schemas - Match VendorRecoveryConfig Prisma schema
// ============================================================================

const ConfigUpdateSchema = z.object({
  isEnabled: z.boolean().optional(),
  enableMessenger: z.boolean().optional(),
  enableEmail: z.boolean().optional(),
  enableSms: z.boolean().optional(),
  enableRetargeting: z.boolean().optional(),
  abandonmentDelayMinutes: z.number().min(10).max(1440).optional(),
  firstReminderDelayMinutes: z.number().min(5).max(1440).optional(),
  secondReminderDelayMinutes: z.number().min(60).max(4320).optional(),
  maxRecoveryAttempts: z.number().min(1).max(5).optional(),
  enableDiscount: z.boolean().optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED', 'FREE_SHIPPING']).optional(),
  discountValue: z.number().min(0).max(100).optional(),
  discountExpiryHours: z.number().min(1).max(168).optional(),
  tokenExpiryHours: z.number().min(1).max(168).optional(),
  maxMessagesPerDay: z.number().min(1).max(1000).optional(),
  maxMessagesPerUser: z.number().min(1).max(10).optional(),
  trackPixelEvents: z.boolean().optional(),
});

// ============================================================================
// Authorization Helper
// ============================================================================

async function authorizeStoreAccess(
  storeId: string,
  userId: string
): Promise<{ authorized: boolean; error?: string }> {
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
      organization: {
        store: {
          id: storeId,
        },
      },
      role: { in: ['OWNER', 'ADMIN'] },
    },
  });

  if (!membership) {
    return { authorized: false, error: 'Unauthorized access to store' };
  }

  return { authorized: true };
}

// ============================================================================
// API Handlers
// ============================================================================

/**
 * GET /api/dashboard/[storeId]/recovery/config
 * Get recovery configuration for a store
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    // Authenticate
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { storeId } = await context.params;

    // Authorize store access
    const authResult = await authorizeStoreAccess(storeId, session.user.id);
    if (!authResult.authorized) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: 403 }
      );
    }

    // Get config (or return defaults)
    const config = await prisma.vendorRecoveryConfig.findUnique({
      where: { storeId },
    });

    if (!config) {
      // Return default config structure matching schema
      const defaultConfig = {
        id: '',
        storeId,
        isEnabled: false,
        enableMessenger: true,
        enableEmail: true,
        enableSms: false,
        enableRetargeting: true,
        abandonmentDelayMinutes: 30,
        firstReminderDelayMinutes: 60,
        secondReminderDelayMinutes: 1440,
        maxRecoveryAttempts: 2,
        messengerFirstTemplate: null,
        messengerSecondTemplate: null,
        emailFirstTemplate: null,
        emailSecondTemplate: null,
        enableDiscount: true,
        discountType: 'PERCENTAGE' as const,
        discountValue: 10,
        discountExpiryHours: 24,
        tokenExpiryHours: 72,
        maxMessagesPerDay: 100,
        maxMessagesPerUser: 2,
        trackPixelEvents: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      return NextResponse.json({
        success: true,
        data: defaultConfig,
      });
    }

    return NextResponse.json({
      success: true,
      data: config,
    });
  } catch (error) {
    logger.error('Failed to fetch recovery config', { error });
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch config',
      },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/dashboard/[storeId]/recovery/config
 * Update recovery configuration
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    // Authenticate
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { storeId } = await context.params;

    // Authorize store access
    const authResult = await authorizeStoreAccess(storeId, session.user.id);
    if (!authResult.authorized) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: 403 }
      );
    }

    // Parse and validate body
    const body = await request.json();
    const validation = ConfigUpdateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Validation failed',
          details: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    // Check prerequisites for enabling channels
    const adjustedData = { ...validation.data };
    
    if (validation.data.enableMessenger) {
      const fbIntegration = await prisma.facebookIntegration.findFirst({
        where: { storeId },
      });
      if (!fbIntegration) {
        // If no Facebook integration, disable Messenger but allow saving other settings
        adjustedData.enableMessenger = false;
        logger.warn('Messenger disabled due to missing Facebook integration', {
          storeId,
          userId: session.user.id,
        });
      }
    }

    // Upsert config with correct field names
    const config = await prisma.vendorRecoveryConfig.upsert({
      where: { storeId },
      update: {
        ...adjustedData,
        updatedAt: new Date(),
      },
      create: {
        storeId,
        isEnabled: adjustedData.isEnabled ?? false,
        enableMessenger: adjustedData.enableMessenger ?? false, // Default to false if no FB integration
        enableEmail: adjustedData.enableEmail ?? true,
        enableSms: adjustedData.enableSms ?? false,
        enableRetargeting: adjustedData.enableRetargeting ?? true,
        abandonmentDelayMinutes: adjustedData.abandonmentDelayMinutes ?? 30,
        firstReminderDelayMinutes: adjustedData.firstReminderDelayMinutes ?? 60,
        secondReminderDelayMinutes: adjustedData.secondReminderDelayMinutes ?? 1440,
        maxRecoveryAttempts: adjustedData.maxRecoveryAttempts ?? 2,
        enableDiscount: adjustedData.enableDiscount ?? true,
        discountType: adjustedData.discountType ?? 'PERCENTAGE',
        discountValue: adjustedData.discountValue ?? 10,
        discountExpiryHours: adjustedData.discountExpiryHours ?? 24,
        tokenExpiryHours: adjustedData.tokenExpiryHours ?? 72,
        maxMessagesPerDay: adjustedData.maxMessagesPerDay ?? 100,
        maxMessagesPerUser: adjustedData.maxMessagesPerUser ?? 2,
        trackPixelEvents: adjustedData.trackPixelEvents ?? true,
      },
    });

    logger.info('Recovery config updated', {
      storeId,
      userId: session.user.id,
      changes: Object.keys(adjustedData),
      messengerDisabled: validation.data.enableMessenger && !adjustedData.enableMessenger,
    });

    return NextResponse.json({
      success: true,
      data: config,
      warning: validation.data.enableMessenger && !adjustedData.enableMessenger
        ? 'Messenger recovery disabled due to missing Facebook integration'
        : undefined,
    });
  } catch (error) {
    logger.error('Failed to update recovery config', { error });
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to update config',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/dashboard/[storeId]/recovery/config
 * Create initial recovery configuration (convenience endpoint)
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  // Delegate to PATCH for upsert behavior
  return PATCH(request, context);
}
