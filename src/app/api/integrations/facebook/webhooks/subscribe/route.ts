/**
 * Webhook Subscription Management API
 * 
 * Manages webhook subscriptions for Facebook integrations.
 * 
 * @route POST /api/integrations/facebook/webhooks/subscribe
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { setupWebhooksForIntegration } from '@/lib/integrations/facebook/webhook-manager';

export async function POST(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's store and Facebook integration
    const membership = await prisma.Membership.findFirst({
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

    if (!membership?.Organization?.Store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const integration = membership.Organization.Store.facebookIntegration;

    if (!integration || !integration.isActive) {
      return NextResponse.json(
        { error: 'Facebook integration not found or inactive' },
        { status: 404 }
      );
    }

    // Setup webhooks
    const result = await setupWebhooksForIntegration(integration.id);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'Some webhook subscriptions failed',
          subscribed: result.subscribed,
          failed: result.failed,
          errors: result.errors,
        },
        { status: 207 } // Multi-status
      );
    }

    return NextResponse.json({
      success: true,
      message: 'All webhooks subscribed successfully',
      subscribed: result.subscribed,
    });
  } catch (error) {
    console.error('Webhook subscription error:', error);
    return NextResponse.json(
      { error: 'Failed to subscribe to webhooks' },
      { status: 500 }
    );
  }
}

