/**
 * Mark Conversation as Read API Route
 * 
 * PATCH: Mark a conversation as read
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createMessengerService } from '@/lib/integrations/facebook/messenger-service';

/**
 * PATCH /api/integrations/facebook/messages/[conversationId]/read
 * 
 * Mark conversation as read
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { conversationId } = await params;

    // Get user's store
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
      },
      include: {
        organization: {
          include: {
            store: true,
          },
        },
      },
    });

    if (!membership?.Organization.Store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const storeId = membership.Organization.Store.id;

    // Get conversation to verify ownership
    const conversation = await prisma.facebookConversation.findFirst({
      where: {
        id: conversationId,
        integration: {
          storeId,
        },
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Mark as read on Facebook
    const service = await createMessengerService(storeId);
    if (service) {
      try {
        await service.markAsRead(conversation.conversationId);
      } catch (error) {
        console.error('Failed to mark conversation as read on Facebook:', error);
        // Continue to update local database even if Facebook API fails
      }
    }

    // Update local database
    await prisma.facebookConversation.update({
      where: { id: conversationId },
      data: {
        unreadCount: 0,
      },
    });

    // Mark all messages in the conversation as read
    await prisma.facebookMessage.updateMany({
      where: {
        conversationId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error('Failed to mark conversation as read:', error);
    return NextResponse.json(
      { error: 'Failed to mark conversation as read' },
      { status: 500 }
    );
  }
}
