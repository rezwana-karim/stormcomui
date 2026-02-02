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
    if (validation.data.enableMessenger) {
      const fbIntegration = await prisma.facebookIntegration.findFirst({
        where: { storeId },
      });
      if (!fbIntegration) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Facebook integration required for Messenger recovery',
          },
          { status: 400 }
        );
      }
    }

    // Upsert config with correct field names
    const config = await prisma.vendorRecoveryConfig.upsert({
      where: { storeId },
      update: {
        ...validation.data,
        updatedAt: new Date(),
      },
      create: {
        storeId,
        isEnabled: validation.data.isEnabled ?? false,
        enableMessenger: validation.data.enableMessenger ?? true,
        enableEmail: validation.data.enableEmail ?? true,
        enableSms: validation.data.enableSms ?? false,
        enableRetargeting: validation.data.enableRetargeting ?? true,
        abandonmentDelayMinutes: validation.data.abandonmentDelayMinutes ?? 30,
        firstReminderDelayMinutes: validation.data.firstReminderDelayMinutes ?? 60,
        secondReminderDelayMinutes: validation.data.secondReminderDelayMinutes ?? 1440,
        maxRecoveryAttempts: validation.data.maxRecoveryAttempts ?? 2,
        enableDiscount: validation.data.enableDiscount ?? true,
        discountType: validation.data.discountType ?? 'PERCENTAGE',
        discountValue: validation.data.discountValue ?? 10,
        discountExpiryHours: validation.data.discountExpiryHours ?? 24,
        tokenExpiryHours: validation.data.tokenExpiryHours ?? 72,
        maxMessagesPerDay: validation.data.maxMessagesPerDay ?? 100,
        maxMessagesPerUser: validation.data.maxMessagesPerUser ?? 2,
        trackPixelEvents: validation.data.trackPixelEvents ?? true,
      },
    });

    logger.info('Recovery config updated', {
      storeId,
      userId: session.user.id,
      changes: Object.keys(validation.data),
    });

    return NextResponse.json({
      success: true,
      data: config,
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
