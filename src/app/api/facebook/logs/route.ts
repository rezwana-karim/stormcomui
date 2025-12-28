/**
 * Facebook Sync Logs API
 * 
 * GET /api/facebook/logs
 * Returns sync operation logs for the authenticated user's store
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get search params for filtering
    const { searchParams } = new URL(request.url);
    const operation = searchParams.get('operation');
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '50');
    const skip = (page - 1) * pageSize;

    // Get user's store
    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id },
      include: {
        organization: {
          include: {
            store: {
              include: {
                facebookIntegration: true,
              },
            },
          },
        },
      },
    });

    if (!membership?.organization?.store?.facebookIntegration) {
      return NextResponse.json(
        { error: 'Facebook integration not found' },
        { status: 404 }
      );
    }

    const integration = membership.organization.store.facebookIntegration;

    // Build where clause
    const where: Prisma.FacebookSyncLogWhereInput = {
      integrationId: integration.id,
    };

    if (operation && operation !== 'ALL') {
      where.operation = operation;
    }

    if (status && status !== 'ALL') {
      where.status = status;
    }

    // Fetch logs with pagination
    const [logs, totalCount] = await Promise.all([
      prisma.facebookSyncLog.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.facebookSyncLog.count({ where }),
    ]);

    return NextResponse.json({
      logs: logs.map(log => ({
        id: log.id,
        operation: log.operation,
        entityType: log.entityType,
        entityName: log.entityId || log.entityType,
        entityId: log.entityId,
        externalId: log.externalId,
        status: log.status,
        error: log.errorMessage,
        errorMessage: log.errorMessage,
        errorCode: log.errorCode,
        requestData: log.requestData,
        responseData: log.responseData,
        duration: log.duration,
        createdAt: log.createdAt.toISOString(),
      })),
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages: Math.ceil(totalCount / pageSize),
      },
    });
  } catch (error) {
    console.error('Error fetching Facebook sync logs:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
