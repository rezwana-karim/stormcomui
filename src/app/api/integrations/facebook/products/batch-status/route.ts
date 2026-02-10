/**
 * Facebook Product Batch Status API Route
 * 
 * Handles batch sync status checking and monitoring.
 * 
 * GET: Check batch job status by ID
 * POST: Manually trigger batch status check
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getProductSyncService } from '@/lib/integrations/facebook/product-sync-service';

/**
 * GET /api/integrations/facebook/products/batch-status
 * Check batch job status
 */
export async function GET(req: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get batch job ID from query params
    const { searchParams } = new URL(req.url);
    const batchJobId = searchParams.get('batchJobId');

    if (!batchJobId) {
      return NextResponse.json(
        { error: 'Batch job ID is required' },
        { status: 400 }
      );
    }

    // Get batch job
    const batchJob = await prisma.facebookBatchJob.findUnique({
      where: { id: batchJobId },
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
          },
        },
      },
    });

    if (!batchJob) {
      return NextResponse.json(
        { error: 'Batch job not found' },
        { status: 404 }
      );
    }

    // Verify user has access to this store
    const hasAccess = batchJob.store.organization.memberships.length > 0;
    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Calculate progress
    const progress =
      batchJob.totalItems > 0
        ? ((batchJob.successCount + batchJob.errorCount) / batchJob.totalItems) * 100
        : 0;

    // Parse errors if present
    const errors = batchJob.errors ? JSON.parse(batchJob.errors) : null;

    return NextResponse.json({
      id: batchJob.id,
      status: batchJob.status,
      totalItems: batchJob.totalItems,
      successCount: batchJob.successCount,
      errorCount: batchJob.errorCount,
      progress: Math.round(progress),
      errors,
      startedAt: batchJob.startedAt,
      completedAt: batchJob.completedAt,
    });
  } catch (error) {
    console.error('Failed to check batch status:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to check batch status',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/integrations/facebook/products/batch-status
 * Manually trigger batch status check (poll until complete)
 */
export async function POST(req: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get request body
    const body = await req.json();
    const { batchJobId, storeId } = body;

    if (!batchJobId || !storeId) {
      return NextResponse.json(
        { error: 'Batch job ID and store ID are required' },
        { status: 400 }
      );
    }

    // Verify user has access to this store
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      include: {
        organization: {
          include: {
            memberships: {
              where: { userId: session.user.id },
            },
          },
        },
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    const hasAccess = store.organization.memberships.length > 0;
    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get product sync service
    const syncService = await getProductSyncService(storeId);
    if (!syncService) {
      return NextResponse.json(
        { error: 'Facebook integration not found or inactive' },
        { status: 404 }
      );
    }

    // Poll batch status with timeout
    const result = await syncService.pollBatchStatus(batchJobId, {
      maxAttempts: 30, // 30 attempts max
      initialDelay: 2000, // Start with 2 seconds
      maxDelay: 10000, // Max 10 seconds between attempts
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to poll batch status:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to poll batch status',
      },
      { status: 500 }
    );
  }
}

