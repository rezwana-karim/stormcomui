/**
 * COD Collection Status Update API
 * PUT /api/orders/[id]/cod-status
 * 
 * Updates the collection status of a COD order (COLLECTED or FAILED)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { CODService } from '@/lib/services/cod.service';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Request validation schema
const updateCODStatusSchema = z.object({
  status: z.enum(['COLLECTED', 'FAILED']),
  collectedAmount: z.number().positive().optional(),
  failureReason: z.string().optional(),
  notes: z.string().optional(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // Get session - must be authenticated
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const params = await context.params;
    const orderId = params.id;

    // Parse and validate request body
    const body = await req.json();
    const validatedData = updateCODStatusSchema.parse(body);

    // Get order and verify access
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        store: {
          include: {
            organization: {
              include: {
                memberships: {
                  where: { userId: session.user.id },
                },
              },
            },
            staff: {
              where: { userId: session.user.id },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    // Check if user has access to this store
    const hasOrgAccess = order.store.organization.memberships.length > 0;
    const hasStaffAccess = order.store.staff.length > 0;

    if (!hasOrgAccess && !hasStaffAccess) {
      return NextResponse.json(
        { success: false, error: 'Forbidden - No access to this store' },
        { status: 403 }
      );
    }

    // Update COD collection status
    const updatedOrder = await CODService.updateCollectionStatus({
      orderId,
      status: validatedData.status,
      collectedAmount: validatedData.collectedAmount,
      failureReason: validatedData.failureReason,
      notes: validatedData.notes,
    });

    return NextResponse.json({
      success: true,
      order: {
        id: updatedOrder!.id,
        orderNumber: updatedOrder!.orderNumber,
        status: updatedOrder!.status,
        paymentStatus: updatedOrder!.paymentStatus,
        codCollectionStatus: updatedOrder!.codCollectionStatus,
        codCollectedAt: updatedOrder!.codCollectedAt,
      },
    });
  } catch (error) {
    console.error('COD status update error:', error);

    // Handle validation errors
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          details: error.issues,
        },
        { status: 400 }
      );
    }

    // Handle business logic errors
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update COD status',
      },
      { status: 400 }
    );
  }
}
