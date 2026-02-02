/**
 * Conversation Messages API Route
 * 
 * GET: Fetch messages for a specific conversation with pagination
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createMessengerService } from '@/lib/integrations/facebook/messenger-service';

/**
 * GET /api/integrations/facebook/messages/[conversationId]
 * 
 * Fetch messages for a conversation with cursor-based pagination
 */
export async function GET(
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

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 100);
    const cursor = searchParams.get('cursor') || undefined;
    const sync = searchParams.get('sync') === 'true';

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

    if (!membership?.organization.store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const storeId = membership.organization.store.id;

    // Get conversation to verify ownership
    const conversation = await prisma.facebookConversation.findFirst({
      where: {
        id: conversationId,
        integration: {
          storeId,
        },
      },
      include: {
        integration: true,
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Sync messages from Facebook if requested
    if (sync) {
      const service = await createMessengerService(storeId);
      if (service) {
        try {
          await service.syncConversationMessages(
            conversation.id,
            conversation.conversationId
          );
        } catch (error) {
          console.error('Failed to sync messages:', error);
          // Continue to fetch from database even if sync fails
        }
      }
    }

    // Build where clause for cursor pagination with proper typing
    const where: {
      conversationId: string;
      id?: { lt: string };
    } = {
      conversationId: conversation.id,
    };

    if (cursor) {
      where.id = {
        lt: cursor, // Get messages before cursor (older messages)
      };
    }

    // Fetch messages
    const messages = await prisma.facebookMessage.findMany({
      where,
      orderBy: {
        createdAt: 'desc', // Latest first
      },
      take: limit + 1, // Fetch one extra to check if there are more
    });

    // Check if there are more messages
    const hasMore = messages.length > limit;
    const messagesToReturn = hasMore ? messages.slice(0, limit) : messages;
    const nextCursor = hasMore ? messagesToReturn[messagesToReturn.length - 1].id : null;

    // Format messages
    const formattedMessages = messagesToReturn.map((msg) => ({
      id: msg.id,
      facebookMessageId: msg.facebookMessageId,
      text: msg.text,
      attachments: msg.attachments ? JSON.parse(msg.attachments) : null,
      fromUserId: msg.fromUserId,
      fromUserName: msg.fromUserName,
      toUserId: msg.toUserId,
      isFromCustomer: msg.isFromCustomer,
      isRead: msg.isRead,
      createdAt: msg.createdAt,
    }));

    return NextResponse.json({
      messages: formattedMessages,
      pagination: {
        hasMore,
        nextCursor,
        limit,
      },
      conversation: {
        id: conversation.id,
        conversationId: conversation.conversationId,
        customerId: conversation.customerId,
        customerName: conversation.customerName,
        customerEmail: conversation.customerEmail,
        unreadCount: conversation.unreadCount,
      },
    });
  } catch (error) {
    console.error('Failed to fetch messages:', error);
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}
