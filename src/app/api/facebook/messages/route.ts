/**
 * Facebook Messages API
 * 
 * Endpoints for managing customer messages from Facebook Messenger.
 * 
 * GET /api/facebook/messages - Get messages list
 * POST /api/facebook/messages/reply - Reply to customer message
 * 
 * @module api/facebook/messages
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { FacebookGraphAPI, logFacebookSync } from '@/lib/facebook/graph-api';
import { decryptIfNeeded } from '@/lib/encryption';

/**
 * GET /api/facebook/messages - Get messages for the store
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const filter = searchParams.get('filter') || 'all';
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Get user's store with Facebook integration
    const store = await prisma.store.findFirst({
      where: {
        organization: {
          memberships: {
            some: { userId: session.user.id },
          },
        },
      },
      include: {
        facebookIntegration: true,
      },
    });

    if (!store?.facebookIntegration) {
      return NextResponse.json({ error: 'Facebook integration not found' }, { status: 404 });
    }

    // Build filter conditions
    const whereClause: {
      integrationId: string;
      isFromCustomer: boolean;
      isRead?: boolean;
      isReplied?: boolean;
    } = {
      integrationId: store.facebookIntegration.id,
      isFromCustomer: true,
    };

    if (filter === 'unread') {
      whereClause.isRead = false;
    } else if (filter === 'replied') {
      whereClause.isReplied = true;
    }

    // Get messages
    const [messages, total] = await Promise.all([
      prisma.facebookMessage.findMany({
        where: whereClause,
        orderBy: { timestamp: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.facebookMessage.count({ where: whereClause }),
    ]);

    // Get unread count
    const unreadCount = await prisma.facebookMessage.count({
      where: {
        integrationId: store.facebookIntegration.id,
        isFromCustomer: true,
        isRead: false,
      },
    });

    return NextResponse.json({
      messages: messages.map((msg) => ({
        id: msg.id,
        facebookUserId: msg.senderId,
        customerName: msg.senderName,
        message: msg.messageText,
        createdAt: msg.timestamp.toISOString(),
        isRead: msg.isRead,
        hasReplied: msg.isReplied,
        conversationId: msg.conversationId,
        attachments: msg.attachments ? JSON.parse(msg.attachments) : null,
      })),
      total,
      unreadCount,
    });
  } catch (error) {
    console.error('Get Facebook messages error:', error);
    return NextResponse.json(
      { error: 'Failed to get messages' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/facebook/messages - Reply to a message
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { messageId, reply } = body;

    if (!messageId || !reply) {
      return NextResponse.json(
        { error: 'messageId and reply are required' },
        { status: 400 }
      );
    }

    // Get the message with integration
    const message = await prisma.facebookMessage.findUnique({
      where: { id: messageId },
      include: {
        integration: true,
      },
    });

    if (!message) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    }

    // Verify user has access to this store's integration
    const store = await prisma.store.findFirst({
      where: {
        id: message.integration.storeId,
        organization: {
          memberships: {
            some: { userId: session.user.id },
          },
        },
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    if (!message.integration.isActive) {
      return NextResponse.json(
        { error: 'Facebook integration not active' },
        { status: 400 }
      );
    }

    // Initialize Facebook API client
    const accessToken = decryptIfNeeded(message.integration.pageAccessToken);
    const fbApi = new FacebookGraphAPI({
      accessToken,
      pageId: message.integration.pageId,
    });

    // Send reply via Facebook Messenger
    const result = await fbApi.sendMessage({
      recipient: { id: message.senderId },
      message: { text: reply },
      messaging_type: 'RESPONSE',
    });

    // Store the reply as a message record
    await prisma.facebookMessage.create({
      data: {
        integrationId: message.integrationId,
        facebookMessageId: result.message_id,
        conversationId: message.conversationId,
        senderId: message.integration.pageId,
        senderName: store.name,
        messageText: reply,
        timestamp: new Date(),
        isFromCustomer: false,
        isRead: true,
        isReplied: true,
        handledBy: session.user.id,
        handledAt: new Date(),
      },
    });

    // Update original message as replied
    await prisma.facebookMessage.update({
      where: { id: messageId },
      data: {
        isRead: true,
        isReplied: true,
        handledBy: session.user.id,
        handledAt: new Date(),
      },
    });

    // Log the reply
    await logFacebookSync({
      integrationId: message.integrationId,
      operation: 'SEND_MESSAGE',
      entityType: 'MESSAGE',
      entityId: messageId,
      externalId: result.message_id,
      status: 'SUCCESS',
    });

    return NextResponse.json({
      success: true,
      messageId: result.message_id,
    });
  } catch (error) {
    console.error('Facebook message reply error:', error);
    return NextResponse.json(
      { error: 'Failed to send reply' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/facebook/messages - Mark messages as read
 */
export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { messageIds } = body;

    if (!messageIds || !Array.isArray(messageIds)) {
      return NextResponse.json(
        { error: 'messageIds array is required' },
        { status: 400 }
      );
    }

    // Update messages as read
    const result = await prisma.facebookMessage.updateMany({
      where: {
        id: { in: messageIds },
        integration: {
          store: {
            organization: {
              memberships: {
                some: { userId: session.user.id },
              },
            },
          },
        },
      },
      data: {
        isRead: true,
      },
    });

    return NextResponse.json({
      success: true,
      updated: result.count,
    });
  } catch (error) {
    console.error('Mark messages as read error:', error);
    return NextResponse.json(
      { error: 'Failed to update messages' },
      { status: 500 }
    );
  }
}
