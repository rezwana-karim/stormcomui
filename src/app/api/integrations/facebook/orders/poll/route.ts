/**
 * Facebook Order Polling API Endpoint
 * 
 * Manual endpoint to trigger order polling from Facebook Commerce Manager.
 * 
 * @route POST /api/integrations/facebook/orders/poll
 * @auth Required (OWNER or ADMIN role)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { OrderPollingService } from '@/lib/integrations/facebook/order-polling-service';

export async function POST(_request: NextRequest) {
  try {
    // Authentication
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's store with Facebook integration
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
      },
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

    if (!membership?.organization?.store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const integration = membership.organization.store.facebookIntegration;

    if (!integration) {
      return NextResponse.json(
        { error: 'Facebook integration not found' },
        { status: 404 }
      );
    }

    if (!integration.isActive) {
      return NextResponse.json(
        { error: 'Facebook integration is not active' },
        { status: 400 }
      );
    }

    if (!integration.orderImportEnabled) {
      return NextResponse.json(
        { error: 'Order import is disabled. Enable it in settings.' },
        { status: 400 }
      );
    }

    // Poll for orders
    const result = await OrderPollingService.pollOrders(integration.id, {
      autoAcknowledge: true,
      limit: 50,
    });

    // Extract the first error message for the client
    const firstError = result.errors?.[0]?.error;

    // Return result
    return NextResponse.json({
      success: result.success,
      message: result.success
        ? `Polling complete. Found ${result.ordersFound} orders, imported ${result.ordersImported}, skipped ${result.ordersSkipped}.`
        : (firstError || 'Polling failed'),
      error: !result.success ? (firstError || 'Polling failed') : undefined,
      ordersFound: result.ordersFound,
      ordersImported: result.ordersImported,
      ordersSkipped: result.ordersSkipped,
      ordersFailed: result.ordersFailed,
      errors: result.errors,
      duration: result.duration,
    });
  } catch (error) {
    console.error('[API] Order polling error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Failed to poll orders';
    
    // Provide helpful guidance based on the error
    let guidance = null;
    if (errorMessage.includes('Commerce Manager')) {
      guidance = {
        issue: 'Commerce Manager not configured',
        fix: 'Set up a Commerce Account (Facebook Shop) in Meta Business Suite',
        link: 'https://business.facebook.com/commerce',
      };
    } else if (errorMessage.includes('permission')) {
      guidance = {
        issue: 'Missing API permissions',
        fix: 'Submit your app for review to get commerce_account_read_orders permission',
        link: 'https://developers.facebook.com/apps',
      };
    } else if (errorMessage.includes('access token') || errorMessage.includes('token expired')) {
      guidance = {
        issue: 'Invalid or expired access token',
        fix: 'Reconnect your Facebook integration to get a fresh access token',
        link: null,
      };
    } else if (errorMessage.includes('FACEBOOK_ENCRYPTION_KEY')) {
      guidance = {
        issue: 'Missing encryption key',
        fix: 'Set FACEBOOK_ENCRYPTION_KEY environment variable',
        link: null,
      };
    }

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        guidance,
      },
      { status: 500 }
    );
  }
}

/**
 * Get polling status and history
 */
export async function GET(_request: NextRequest) {
  try {
    // Authentication
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's store with Facebook integration
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
      },
      include: {
        organization: {
          include: {
            store: {
              include: {
                facebookIntegration: {
                  include: {
                    orders: {
                      take: 20,
                      orderBy: {
                        createdAt: 'desc',
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!membership?.organization?.store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const integration = membership.organization.store.facebookIntegration;

    if (!integration) {
      return NextResponse.json(
        { error: 'Facebook integration not found' },
        { status: 404 }
      );
    }

    const recentOrders = integration.orders || [];
    const lastPollTime = integration.lastSyncAt;
    const timeSinceLastPoll = lastPollTime
      ? Math.floor((Date.now() - new Date(lastPollTime).getTime()) / 1000 / 60)
      : null;

    return NextResponse.json({
      success: true,
      polling: {
        enabled: integration.orderImportEnabled,
        lastPoll: lastPollTime,
        minutesSinceLastPoll: timeSinceLastPoll,
        nextPollEstimate: timeSinceLastPoll !== null ? Math.max(0, 10 - timeSinceLastPoll) : null,
      },
      recentOrders: recentOrders.map((order: { id: string; facebookOrderId: string; orderData: string; orderStatus: string; createdAt: Date }) => {
        // Parse orderData to extract buyer name if available
        let buyerName = 'Unknown';
        try {
          const orderDataParsed = JSON.parse(order.orderData);
          buyerName = orderDataParsed.buyer_details?.name || 
                     orderDataParsed.shipping_address?.name || 
                     'Unknown';
        } catch {
          // If parsing fails, use default
        }
        return {
          id: order.id,
          facebookOrderId: order.facebookOrderId,
          buyerName,
          orderStatus: order.orderStatus,
          createdAt: order.createdAt,
        };
      }),
    });
  } catch (error) {
    console.error('[API] Get polling status error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get polling status',
      },
      { status: 500 }
    );
  }
}

