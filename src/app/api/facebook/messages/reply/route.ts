/**
 * Facebook Message Reply API
 * 
 * Sends a reply to a customer message via Facebook Messenger API.
 * POST /api/facebook/messages/reply
 * 
 * @module app/api/facebook/messages/reply/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getCurrentOrganizationId } from '@/lib/get-current-user';
import { FacebookGraphAPI } from '@/lib/facebook/graph-api';
import { decrypt } from '@/lib/encryption';
import { z } from 'zod';

// Request body schema
const ReplySchema = z.object({
  messageId: z.string().min(1, 'Message ID is required'),
  reply: z.string().min(1, 'Reply text is required').max(2000, 'Reply must be under 2000 characters'),
});

/**
 * Sanitize user input for logging (prevent log injection)
 */
function sanitizeForLog(value: string): string {
  return value.replace(/[\n\r\t\x00-\x1F\x7F]/g, '').slice(0, 100);
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get organization context
    const organizationId = await getCurrentOrganizationId();
    if (!organizationId) {
      return NextResponse.json({ error: 'No organization selected' }, { status: 400 });
    }

    // Parse and validate request body
    const body = await request.json();
    const validation = ReplySchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const { messageId, reply } = validation.data;

    // Find the message and verify access
    const message = await prisma.facebookMessage.findUnique({
      where: { id: messageId },
      include: {
        integration: {
          include: {
            store: true,
          },
        },
      },
    });

    if (!message) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    }

    // Verify the message belongs to user's organization
    if (message.integration.store.organizationId !== organizationId) {
      console.warn(`[FB Reply] Unauthorized access attempt for message ${sanitizeForLog(messageId)} by org ${sanitizeForLog(organizationId)}`);
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Get Facebook integration credentials
    const integration = message.integration;
    if (!integration.isActive) {
      return NextResponse.json({ error: 'Facebook integration is not active' }, { status: 400 });
    }

    // Decrypt the page access token
    let pageAccessToken: string;
    try {
      pageAccessToken = decrypt(integration.pageAccessToken);
    } catch {
      console.error('[FB Reply] Failed to decrypt access token');
      return NextResponse.json({ error: 'Failed to access Facebook credentials' }, { status: 500 });
    }

    // Send reply via Facebook Messenger API
    const graphAPI = new FacebookGraphAPI({
      accessToken: pageAccessToken,
      pageId: integration.pageId,
    });

    try {
      await graphAPI.sendMessage({
        recipient: { id: message.senderId },
        message: { text: reply },
        messaging_type: 'RESPONSE',
      });
    } catch (error) {
      console.error('[FB Reply] Failed to send message:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return NextResponse.json(
        { error: 'Failed to send reply to Facebook', details: errorMessage },
        { status: 502 }
      );
    }

    // Update message status in database
    await prisma.facebookMessage.update({
      where: { id: messageId },
      data: {
        isRead: true,
        isReplied: true,
        handledBy: session.user.id,
        handledAt: new Date(),
      },
    });

    // Log the reply action
    await prisma.facebookSyncLog.create({
      data: {
        integrationId: integration.id,
        operation: 'REPLY_MESSAGE',
        status: 'SUCCESS',
        entityType: 'MESSAGE',
        entityId: messageId,
        externalId: message.facebookMessageId,
        responseData: JSON.stringify({
          action: 'reply_sent',
          recipientName: message.senderName || message.senderId.slice(0, 8),
          replyLength: reply.length,
          handledBy: session.user.id,
        }),
      },
    });

    console.log(`[FB Reply] Successfully sent reply for message ${sanitizeForLog(messageId)}`);

    return NextResponse.json({
      success: true,
      message: 'Reply sent successfully',
    });
  } catch (error) {
    console.error('[FB Reply] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
