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
// Validation Schemas
// ============================================================================

const ConfigUpdateSchema = z.object({
  recoveryEnabled: z.boolean().optional(),
  abandonmentThresholdMinutes: z.number().min(10).max(1440).optional(), // 10 min to 24 hours
  maxRecoveryAttempts: z.number().min(1).max(5).optional(),
  firstAttemptDelayMinutes: z.number().min(5).max(1440).optional(),
  secondAttemptDelayMinutes: z.number().min(60).max(4320).optional(), // 1 hour to 3 days
  thirdAttemptDelayMinutes: z.number().min(1440).max(10080).optional(), // 1 day to 7 days
  messengerEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  discountEnabled: z.boolean().optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED']).optional(),
  discountValue: z.number().min(0).max(100).optional(),
  discountMinCartValue: z.number().min(0).optional(),
  messageTemplate: z.string().max(1000).optional(),
  subjectTemplate: z.string().max(200).optional(),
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
        Store: {
          some: { id: storeId },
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
    let config = await prisma.vendorRecoveryConfig.findUnique({
      where: { storeId },
    });

    if (!config) {
      // Return default config structure
      config = {
        id: '',
        storeId,
        recoveryEnabled: false,
        abandonmentThresholdMinutes: 60,
        maxRecoveryAttempts: 3,
        firstAttemptDelayMinutes: 30,
        secondAttemptDelayMinutes: 1440, // 24 hours
        thirdAttemptDelayMinutes: 4320, // 3 days
        messengerEnabled: true,
        emailEnabled: false,
        smsEnabled: false,
        discountEnabled: false,
        discountType: 'PERCENTAGE',
        discountValue: null,
        discountMinCartValue: null,
        messageTemplate: 'Hi {{customer_name}}! You left some items in your cart. Complete your order now!',
        subjectTemplate: 'Don\'t forget your cart at {{store_name}}!',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as typeof config;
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
    if (validation.data.messengerEnabled) {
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

    // Upsert config
    const config = await prisma.vendorRecoveryConfig.upsert({
      where: { storeId },
      update: {
        ...validation.data,
        updatedAt: new Date(),
      },
      create: {
        storeId,
        recoveryEnabled: validation.data.recoveryEnabled ?? false,
        abandonmentThresholdMinutes: validation.data.abandonmentThresholdMinutes ?? 60,
        maxRecoveryAttempts: validation.data.maxRecoveryAttempts ?? 3,
        firstAttemptDelayMinutes: validation.data.firstAttemptDelayMinutes ?? 30,
        secondAttemptDelayMinutes: validation.data.secondAttemptDelayMinutes ?? 1440,
        thirdAttemptDelayMinutes: validation.data.thirdAttemptDelayMinutes ?? 4320,
        messengerEnabled: validation.data.messengerEnabled ?? true,
        emailEnabled: validation.data.emailEnabled ?? false,
        smsEnabled: validation.data.smsEnabled ?? false,
        discountEnabled: validation.data.discountEnabled ?? false,
        discountType: validation.data.discountType ?? 'PERCENTAGE',
        discountValue: validation.data.discountValue ?? null,
        discountMinCartValue: validation.data.discountMinCartValue ?? null,
        messageTemplate: validation.data.messageTemplate ?? 
          'Hi {{customer_name}}! You left some items in your cart. Complete your order now!',
        subjectTemplate: validation.data.subjectTemplate ?? 
          'Don\'t forget your cart at {{store_name}}!',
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
