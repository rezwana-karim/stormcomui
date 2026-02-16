/**
 * Facebook Messenger API Routes
 * 
 * GET: List conversations with pagination, search, and filters
 * POST: Send a message to a conversation
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createMessengerService } from '@/lib/integrations/facebook/messenger-service';

/**
 * GET /api/integrations/facebook/messages
 * 
 * List conversations with pagination and filters
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(searchParams.get('limit') || '25', 10), 100);
    const search = searchParams.get('search') || '';
    const unreadOnly = searchParams.get('unreadOnly') === 'true';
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

    // Get integration
    const integration = await prisma.facebookIntegration.findUnique({
      where: { storeId },
    });

    if (!integration || !integration.messengerEnabled) {
      return NextResponse.json(
        { error: 'Messenger integration not enabled' },
        { status: 400 }
      );
    }

    // Sync conversations if requested
    if (sync) {
      const service = await createMessengerService(storeId);
      if (service) {
        try {
          await service.syncConversations(integration.id);
        } catch (error) {
          console.error('Failed to sync conversations:', error);
          // Continue to fetch from database even if sync fails
        }
      }
    }

    // Build where clause with proper typing
    type WhereClause = {
      integrationId: string;
      isArchived: boolean;
      unreadCount?: { gt: number };
      OR?: Array<{
        customerName?: { contains: string; mode: 'insensitive' };
        customerEmail?: { contains: string; mode: 'insensitive' };
        snippet?: { contains: string; mode: 'insensitive' };
      }>;
    };
    
    const where: WhereClause = {
      integrationId: integration.id,
      isArchived: false,
    };

    if (unreadOnly) {
      where.unreadCount = {
        gt: 0,
      };
    }

    if (search) {
      where.OR = [
        {
          customerName: {
            contains: search,
            mode: 'insensitive' as const,
          },
        },
        {
          customerEmail: {
            contains: search,
            mode: 'insensitive' as const,
          },
        },
        {
          snippet: {
            contains: search,
            mode: 'insensitive' as const,
          },
        },
      ];
    }

    // Get total count
    const total = await prisma.facebookConversation.count({ where });

    // Get paginated conversations
    const conversations = await prisma.facebookConversation.findMany({
      where,
      orderBy: {
        lastMessageAt: 'desc',
      },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        conversationId: true,
        customerId: true,
        customerName: true,
        customerEmail: true,
        messageCount: true,
        unreadCount: true,
        snippet: true,
        lastMessageAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      conversations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Failed to fetch conversations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch conversations' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/integrations/facebook/messages
 * 
 * Send a message to a conversation
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { conversationId, recipientId, message } = body;

    if (!conversationId || !recipientId || !message) {
      return NextResponse.json(
        { error: 'Missing required fields: conversationId, recipientId, message' },
        { status: 400 }
      );
    }

    if (typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json(
        { error: 'Message cannot be empty' },
        { status: 400 }
      );
    }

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

    if (!conversation.integration.messengerEnabled) {
      return NextResponse.json(
        { error: 'Messenger integration not enabled' },
        { status: 400 }
      );
    }

    // Send message via Graph API
    const service = await createMessengerService(storeId);
    if (!service) {
      return NextResponse.json(
        { error: 'Messenger service not available' },
        { status: 400 }
      );
    }

    const response = await service.sendMessage(recipientId, message.trim());

    // Save message to database
    await prisma.facebookMessage.create({
      data: {
        conversationId: conversation.id,
        facebookMessageId: response.message_id,
        text: message.trim(),
        fromUserId: conversation.integration.pageId,
        fromUserName: conversation.integration.pageName,
        toUserId: recipientId,
        isFromCustomer: false,
        isRead: true,
      },
    });

    // Update conversation
    await prisma.facebookConversation.update({
      where: { id: conversation.id },
      data: {
        snippet: message.trim().substring(0, 100),
        lastMessageAt: new Date(),
        messageCount: {
          increment: 1,
        },
      },
    });

    return NextResponse.json({
      success: true,
      messageId: response.message_id,
    });
  } catch (error) {
    console.error('Failed to send message:', error);
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Failed to send message',
      },
      { status: 500 }
    );
  }
}

