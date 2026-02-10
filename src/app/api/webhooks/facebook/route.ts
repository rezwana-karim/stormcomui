/**
 * Facebook Webhook Handler
 * 
 * Handles webhook events from Facebook for orders, messages, and other events.
 * 
 * @route GET /api/webhooks/facebook - Webhook verification
 * @route POST /api/webhooks/facebook - Webhook events
 */

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';

const FACEBOOK_CONFIG = {
  APP_SECRET: process.env.FACEBOOK_APP_SECRET || '',
  WEBHOOK_VERIFY_TOKEN: process.env.FACEBOOK_WEBHOOK_VERIFY_TOKEN || '',
};

/**
 * Webhook verification (GET)
 * Facebook sends this when you configure the webhook in the app dashboard
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  // Verify the webhook
  if (mode === 'subscribe' && token === FACEBOOK_CONFIG.WEBHOOK_VERIFY_TOKEN) {
    console.log('Facebook webhook verified successfully');
    return new NextResponse(challenge, { status: 200 });
  }

  console.error('Facebook webhook verification failed');
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

/**
 * Webhook events (POST)
 * Facebook sends this for order updates, messages, etc.
 */
export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get('x-hub-signature-256');
    const rawBody = await request.text();

    // Validate signature
    if (!signature || !validateSignature(rawBody, signature, FACEBOOK_CONFIG.APP_SECRET)) {
      console.error('Invalid Facebook webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
    }

    const payload = JSON.parse(rawBody);
    
    // Log webhook for debugging and audit trail
    try {
      await prisma.facebookWebhookLog.create({
        data: {
          eventType: payload.object || 'unknown',
          objectType: payload.object || 'unknown',
          payload: rawBody,
          signature,
          status: 'pending',
        },
      });
    } catch (logError) {
      console.error('Failed to log webhook:', logError);
      // Continue processing even if logging fails
    }

    // Process webhook asynchronously (don't block the response)
    processWebhookAsync(payload).catch(error => {
      console.error('Webhook processing error:', error);
    });

    // Return 200 immediately to acknowledge receipt
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

/**
 * Validate webhook signature using HMAC SHA-256
 */
function validateSignature(payload: string, signature: string, appSecret: string): boolean {
  const expected = crypto
    .createHmac('sha256', appSecret)
    .update(payload)
    .digest('hex');
  
  return signature === `sha256=${expected}`;
}

/**
 * Facebook webhook payload types
 */
interface WebhookEntry {
  id: string;
  messaging?: WebhookMessage[];
  changes?: WebhookChange[];
}

interface WebhookMessage {
  sender?: { id: string };
  from?: { id: string };
  message?: {
    mid: string;
    text?: string;
  };
  mid?: string;
  text?: string;
  timestamp?: number;
}

interface WebhookChange {
  field: string;
  value: Record<string, unknown>;
}

interface WebhookPayload {
  object: string;
  entry?: WebhookEntry[];
}

/**
 * Process webhook payload asynchronously
 * This runs in the background after responding to Facebook
 */
async function processWebhookAsync(payload: WebhookPayload): Promise<void> {
  console.log('Processing webhook:', payload.object);
  
  try {
    if (payload.entry && payload.entry[0]) {
      // Process each entry
      for (const entry of payload.entry) {
        // Handle messaging events
        if (entry.messaging) {
          for (const message of entry.messaging) {
            await handleMessageEvent(message, entry.id);
          }
        }
        
        // Handle changes (orders, feed, etc.)
        if (entry.changes) {
          for (const change of entry.changes) {
            console.log('Webhook change:', change.field, change.value);
            
            // Route to appropriate handler
            switch (change.field) {
              case 'commerce_order':
                await handleOrderEvent(change.value, entry.id);
                break;
              case 'messages':
                await handleMessageEvent(change.value, entry.id);
                break;
              default:
                console.log('Unhandled webhook field:', change.field);
            }
          }
        }
      }
    }
  } catch (error) {
    console.error('Webhook processing error:', error);
  }
}

/**
 * Handle order events from Facebook
 */
async function handleOrderEvent(orderData: { id?: unknown; order_id?: unknown } & Record<string, unknown>, pageId: string): Promise<void> {
  try {
    // Find integration by page ID
    const integration = await prisma.facebookIntegration.findFirst({
      where: { pageId },
    });

    if (!integration || !integration.orderImportEnabled) {
      console.log('Order import disabled for page:', pageId);
      return;
    }

    const orderId = orderData.id || orderData.order_id;
    if (!orderId || typeof orderId !== 'string') {
      console.error('No order ID in webhook payload');
      return;
    }

    // Import order using order import service
    const { getOrderImportService } = await import('@/lib/integrations/facebook/order-import-service');
    const importService = await getOrderImportService(integration.storeId);

    if (!importService) {
      console.error('Could not create order import service');
      return;
    }

    const result = await importService.importOrder(orderId);
    
    if (result.success) {
      console.log('Order imported successfully:', orderId, '→', result.stormcomOrderId);
    } else {
      console.error('Order import failed:', result.error);
    }
  } catch (error) {
    console.error('Error handling order event:', error);
  }
}

/**
 * Handle message events from Facebook Messenger
 */
async function handleMessageEvent(messageData: WebhookMessage, pageId: string): Promise<void> {
  try {
    // Find integration by page ID
    const integration = await prisma.facebookIntegration.findFirst({
      where: { pageId },
    });

    if (!integration || !integration.messengerEnabled) {
      console.log('Messenger disabled for page:', pageId);
      return;
    }

    // Extract message details
    const senderId = messageData.sender?.id || messageData.from?.id;
    const messageId = messageData.message?.mid || messageData.mid;
    const messageText = messageData.message?.text || messageData.text;
    const timestamp = messageData.timestamp || Date.now();

    if (!senderId || !messageId) {
      console.error('Missing sender or message ID in webhook payload');
      return;
    }

    // Find or create conversation
    let conversation = await prisma.facebookConversation.findFirst({
      where: {
        integrationId: integration.id,
        customerId: senderId,
      },
    });

    if (!conversation) {
      conversation = await prisma.facebookConversation.create({
        data: {
          integrationId: integration.id,
          conversationId: `${pageId}_${senderId}`,
          customerId: senderId,
          customerName: 'Facebook User',
          lastMessageAt: new Date(timestamp),
          unreadCount: 1,
        },
      });
    }

    // Save message
    await prisma.facebookMessage.create({
      data: {
        conversationId: conversation.id,
        facebookMessageId: messageId,
        fromUserId: senderId,
        fromUserName: 'Facebook User',
        text: messageText || '',
        isFromCustomer: true,
      },
    });

    // Update conversation
    await prisma.facebookConversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: new Date(timestamp),
        unreadCount: { increment: 1 },
      },
    });

    console.log('Message saved:', messageId);
  } catch (error) {
    console.error('Error handling message event:', error);
  }
}

