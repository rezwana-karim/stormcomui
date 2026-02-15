/**
 * Facebook Integration Disconnect API
 * 
 * Disconnects the Facebook Shop integration and cleans up related data.
 * 
 * @route POST /api/integrations/facebook/disconnect
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { WebhookManager } from '@/lib/integrations/facebook/webhook-manager';
import { decrypt } from '@/lib/integrations/facebook/encryption';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get request body
    const body = await request.json().catch(() => ({}));
    const { keepData = false } = body;

    // Get user's store and Facebook integration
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
        { error: 'No Facebook integration found' },
        { status: 404 }
      );
    }

    // Try to unsubscribe from webhooks (don't fail if this fails)
    try {
      const accessToken = decrypt(integration.accessToken);
      const webhookManager = new WebhookManager(
        integration.pageId,
        accessToken
      );
      
      // Unsubscribe from all webhook fields
      await webhookManager.unsubscribe([
        'commerce_order',
        'messages',
        'messaging_postbacks',
        'feed',
      ]);
    } catch (webhookError) {
      console.error('Failed to unsubscribe from webhooks:', webhookError);
      // Continue with disconnect even if webhook cleanup fails
    }

    if (keepData) {
      // Just deactivate the integration, keep data for potential reconnection
      await prisma.facebookIntegration.update({
        where: { id: integration.id },
        data: {
          isActive: false,
          lastError: 'Disconnected by user',
        },
      });
    } else {
      // Delete the integration and all related data
      // Use transaction to ensure consistency
      await prisma.$transaction(async (tx) => {
        // Delete in order due to foreign key constraints
        
        // Delete messages first
        await tx.facebookMessage.deleteMany({
          where: {
            conversation: {
              integrationId: integration.id,
            },
          },
        });
        
        // Delete conversations
        await tx.facebookConversation.deleteMany({
          where: { integrationId: integration.id },
        });
        
        // Delete orders
        await tx.facebookOrder.deleteMany({
          where: { integrationId: integration.id },
        });
        
        // Delete inventory snapshots
        await tx.facebookInventorySnapshot.deleteMany({
          where: { integrationId: integration.id },
        });
        
        // Delete products
        await tx.facebookProduct.deleteMany({
          where: { integrationId: integration.id },
        });
        
        // Delete the integration itself
        await tx.facebookIntegration.delete({
          where: { id: integration.id },
        });
      });
    }

    // Clean up any OAuth state tokens for this store
    await prisma.facebookOAuthState.deleteMany({
      where: { storeId: membership.organization.store.id },
    });

    return NextResponse.json({
      success: true,
      message: keepData 
        ? 'Facebook integration deactivated. Data preserved for reconnection.'
        : 'Facebook integration disconnected and data deleted.',
    });
  } catch (error) {
    console.error('Disconnect error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to disconnect Facebook integration' },
      { status: 500 }
    );
  }
}

