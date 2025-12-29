/**
 * Facebook Webhooks Endpoint
 * 
 * Handles webhooks from Facebook for orders, messages, and catalog updates
 * 
 * GET  /api/webhooks/facebook - Webhook verification
 * POST /api/webhooks/facebook - Webhook event receiver
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { FacebookGraphAPI } from '@/lib/facebook/graph-api';
import { logFacebookSync } from '@/lib/facebook/graph-api';
import crypto from 'crypto';

/**
 * Sanitize user input for safe logging.
 * Removes control characters that could be used for log injection attacks.
 */
function sanitizeForLog(input: string | null | undefined): string {
  if (!input) return '';
  return input.replace(/[\x00-\x1F\x7F\r\n\t]/g, '');
}

/**
 * Webhook verification (GET request from Facebook)
 * 
 * Facebook sends a GET request with hub.mode, hub.verify_token, and hub.challenge
 * to verify webhook endpoint ownership. The challenge must be returned as-is.
 * 
 * @see https://developers.facebook.com/docs/graph-api/webhooks/getting-started
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  // Check if mode and token are correct
  if (mode === 'subscribe' && token === process.env.FACEBOOK_WEBHOOK_VERIFY_TOKEN) {
    // Validate challenge format to prevent XSS attacks.
    // Facebook challenges are alphanumeric strings.
    if (!challenge || !/^[a-zA-Z0-9_-]+$/.test(challenge)) {
      console.error('[Facebook Webhook] Invalid challenge format received');
      return new NextResponse('Invalid challenge format', { status: 400 });
    }
    console.log('[Facebook Webhook] Verification successful');
    return new NextResponse(challenge, { status: 200 });
  }

  console.log('[Facebook Webhook] Verification failed - invalid mode or token');
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

/**
 * Webhook event receiver (POST request from Facebook)
 */
export async function POST(req: NextRequest) {
  try {
    // Verify webhook signature
    const signature = req.headers.get('x-hub-signature-256');
    const body = await req.text();

    if (!verifyWebhookSignature(body, signature)) {
      console.error('Invalid webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
    }

    const data = JSON.parse(body);

    // Process each entry in the webhook
    if (data.entry && Array.isArray(data.entry)) {
      for (const entry of data.entry) {
        // Handle different webhook types
        if (entry.changes) {
          // Commerce orders
          for (const change of entry.changes) {
            if (change.field === 'commerce_orders') {
              await handleOrderWebhook(entry.id, change.value);
            }
          }
        }

        // Handle messenger messages
        if (entry.messaging) {
          for (const messagingEvent of entry.messaging) {
            await handleMessengerWebhook(entry.id, messagingEvent);
          }
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Facebook webhook error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}

/**
 * Verify webhook signature using HMAC SHA256
 */
function verifyWebhookSignature(payload: string, signature: string | null): boolean {
  if (!signature || !process.env.FACEBOOK_APP_SECRET) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.FACEBOOK_APP_SECRET)
    .update(payload)
    .digest('hex');

  const signatureHash = signature.replace('sha256=', '');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(signatureHash, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  } catch (_error) {
    return false;
  }
}

/**
 * Handle commerce order webhook
 */
async function handleOrderWebhook(pageId: string, value: Record<string, unknown>) {
  try {
    // Find integration for this page
    const integration = await prisma.facebookIntegration.findUnique({
      where: { pageId },
      include: { store: true },
    });

    if (!integration) {
      console.error(`[Facebook Webhook] No integration found for page ${sanitizeForLog(pageId)}`);
      return;
    }

    const { order_id, event } = value as { order_id: string; event: string };

    if (event === 'ORDER_CREATED') {
      await handleOrderCreated(integration, order_id as string);
    } else if (event === 'ORDER_UPDATED') {
      await handleOrderUpdated(integration, order_id as string);
    }
  } catch (error) {
    console.error('[Facebook Webhook] Order webhook error:', error);
  }
}

/**
 * Handle new order created on Facebook
 */
async function handleOrderCreated(
  integration: { id: string; storeId: string; pageAccessToken: string; pageId: string },
  facebookOrderId: string
) {
  try {
    // Check if order already exists
    const existingOrder = await prisma.facebookOrder.findUnique({
      where: { facebookOrderId },
    });

    if (existingOrder) {
      console.log(`[Facebook Webhook] Order ${sanitizeForLog(facebookOrderId)} already processed`);
      return;
    }

    // Get order details from Facebook
    const fbApi = new FacebookGraphAPI({
      accessToken: integration.pageAccessToken,
      pageId: integration.pageId,
    });

    const orderData = (await fbApi.getOrder(facebookOrderId)) as {
      merchant_order_id?: string;
      buyer_details?: { name?: string; email?: string; phone?: string };
      shipping_address?: {
        street1?: string;
        street2?: string;
        city?: string;
        state?: string;
        postal_code?: string;
        country?: string;
      };
      order_status?: { state?: string };
      payment_status?: string;
      total_price?: { amount?: string };
      currency?: string;
      items?: { data?: Array<{ retailer_id?: string; quantity?: number; price_per_unit?: { amount?: string }; product_name?: string }> };
    };

    // Store Facebook order
    const facebookOrder = await prisma.facebookOrder.create({
      data: {
        integrationId: integration.id,
        facebookOrderId,
        merchantOrderId: orderData.merchant_order_id || null,
        buyerName: orderData.buyer_details?.name || 'Unknown',
        buyerEmail: orderData.buyer_details?.email || null,
        buyerPhone: orderData.buyer_details?.phone || null,
        shippingStreet1: orderData.shipping_address?.street1 || null,
        shippingStreet2: orderData.shipping_address?.street2 || null,
        shippingCity: orderData.shipping_address?.city || null,
        shippingState: orderData.shipping_address?.state || null,
        shippingPostalCode: orderData.shipping_address?.postal_code || null,
        shippingCountry: orderData.shipping_address?.country || null,
        facebookStatus: orderData.order_status?.state || 'CREATED',
        paymentStatus: orderData.payment_status || 'PENDING',
        /**
         * Facebook sends amounts in smallest currency units (e.g., cents, paise).
         * Division by 100 assumes 2 decimal places, which is correct for most currencies.
         * 
         * Note: Some currencies use different decimal places:
         * - 0 decimals: JPY (Japanese Yen), KRW (Korean Won)
         * - 3 decimals: BHD (Bahraini Dinar), KWD (Kuwaiti Dinar)
         * 
         * TODO: Consider implementing currency-specific decimal handling for accuracy.
         * @see https://developers.facebook.com/docs/commerce/commerce-platform-apis
         */
        totalAmount: parseFloat(orderData.total_price?.amount || '0') / 100,
        currency: orderData.currency || 'BDT',
        rawPayload: JSON.stringify(orderData),
        processingStatus: 'PENDING',
      },
    });

    // Create StormCom order
    const orderNumber = `FB-${Date.now()}`;
    const orderItems = [];

    for (const item of orderData.items?.data || []) {
      // Find product by retailer_id
      const facebookProduct = await prisma.facebookProduct.findUnique({
        where: {
          integrationId_retailerId: {
            integrationId: integration.id,
            retailerId: item.retailer_id || '',
          },
        },
        include: { product: true },
      });

      if (facebookProduct) {
        const itemQuantity = item.quantity || 0;
        const itemPrice = parseFloat(item.price_per_unit?.amount || '0') / 100;
        
        orderItems.push({
          productId: facebookProduct.productId,
          productName: item.product_name || 'Unknown Product',
          sku: facebookProduct.product.sku,
          price: itemPrice,
          quantity: itemQuantity,
          subtotal: itemPrice * itemQuantity,
          taxAmount: 0,
          discountAmount: 0,
          totalAmount: itemPrice * itemQuantity,
        });
      }
    }

    const stormComOrder = await prisma.order.create({
      data: {
        storeId: integration.storeId,
        orderNumber,
        customerEmail: orderData.buyer_details?.email || '',
        customerName: orderData.buyer_details?.name || '',
        customerPhone: orderData.buyer_details?.phone || '',
        shippingAddress: `${orderData.shipping_address?.street1 || ''}, ${orderData.shipping_address?.city || ''}, ${orderData.shipping_address?.state || ''} ${orderData.shipping_address?.postal_code || ''}`,
        billingAddress: `${orderData.shipping_address?.street1 || ''}, ${orderData.shipping_address?.city || ''}, ${orderData.shipping_address?.state || ''} ${orderData.shipping_address?.postal_code || ''}`,
        subtotal: facebookOrder.totalAmount,
        taxAmount: 0,
        shippingAmount: 0,
        totalAmount: facebookOrder.totalAmount,
        paymentMethod: 'CREDIT_CARD',
        paymentGateway: 'MANUAL',
        paymentStatus: 'PENDING',
        status: 'PENDING',
        notes: 'Source: FACEBOOK_SHOP',
        items: {
          create: orderItems,
        },
      },
    });

    // Link Facebook order to StormCom order
    await prisma.facebookOrder.update({
      where: { id: facebookOrder.id },
      data: {
        orderId: stormComOrder.id,
        processingStatus: 'PROCESSED',
      },
    });

    // Log successful sync
    await logFacebookSync({
      integrationId: integration.id,
      operation: 'ORDER_CREATED',
      entityType: 'ORDER',
      entityId: stormComOrder.id,
      externalId: facebookOrderId,
      status: 'SUCCESS',
      requestData: orderData,
    });

    console.log(`[Facebook Webhook] Created order ${sanitizeForLog(orderNumber)} from Facebook order ${sanitizeForLog(facebookOrderId)}`);
  } catch (error) {
    console.error('[Facebook Webhook] Order creation error:', error);
    
    // Log failed sync
    await logFacebookSync({
      integrationId: integration.id,
      operation: 'ORDER_CREATED',
      entityType: 'ORDER',
      externalId: facebookOrderId,
      status: 'FAILED',
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Handle order update from Facebook
 */
async function handleOrderUpdated(
  integration: { id: string; pageAccessToken: string; pageId: string },
  facebookOrderId: string
) {
  try {
    const facebookOrder = await prisma.facebookOrder.findUnique({
      where: { facebookOrderId },
      include: { order: true },
    });

    if (!facebookOrder) {
      console.error(`[Facebook Webhook] Facebook order ${sanitizeForLog(facebookOrderId)} not found`);
      return;
    }

    // Get updated order details
    const fbApi = new FacebookGraphAPI({
      accessToken: integration.pageAccessToken,
      pageId: integration.pageId,
    });

    const orderData = (await fbApi.getOrder(facebookOrderId)) as {
      order_status?: { state?: string };
      payment_status?: string;
    };

    // Update Facebook order
    await prisma.facebookOrder.update({
      where: { id: facebookOrder.id },
      data: {
        facebookStatus: orderData.order_status?.state || facebookOrder.facebookStatus,
        paymentStatus: orderData.payment_status || facebookOrder.paymentStatus,
        rawPayload: JSON.stringify(orderData),
      },
    });

    // Update StormCom order status if linked
    if (facebookOrder.orderId) {
      const statusMap: Record<string, string> = {
        CREATED: 'PENDING',
        PROCESSING: 'PROCESSING',
        SHIPPED: 'SHIPPED',
        COMPLETED: 'DELIVERED',
        CANCELLED: 'CANCELED',
        REFUNDED: 'REFUNDED',
      };

      const newStatus = statusMap[orderData.order_status?.state || 'CREATED'] || 'PENDING';

      await prisma.order.update({
        where: { id: facebookOrder.orderId },
        data: { status: newStatus as 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELED' },
      });
    }

    console.log(`[Facebook Webhook] Updated order ${sanitizeForLog(facebookOrderId)}`);
  } catch (error) {
    console.error('[Facebook Webhook] Order update error:', error);
  }
}

/**
 * Handle Facebook Messenger webhook
 */
async function handleMessengerWebhook(
  pageId: string,
  messagingEvent: Record<string, unknown>
) {
  try {
    // Find integration for this page
    const integration = await prisma.facebookIntegration.findUnique({
      where: { pageId },
    });

    if (!integration) {
      console.error(`[Facebook Webhook] No integration found for page ${sanitizeForLog(pageId)}`);
      return;
    }

    const { sender, timestamp, message } = messagingEvent as {
      sender: { id: string };
      timestamp: number;
      message?: {
        mid: string;
        text?: string;
        attachments?: Array<unknown>;
      };
    };

    if (!message) {
      return; // Skip non-message events
    }

    // Store message
    await prisma.facebookMessage.create({
      data: {
        integrationId: integration.id,
        facebookMessageId: message.mid,
        conversationId: sender.id,
        senderId: sender.id,
        messageText: message.text || '',
        attachments: message.attachments ? JSON.stringify(message.attachments) : null,
        timestamp: new Date(timestamp),
        isFromCustomer: true,
        isRead: false,
        isReplied: false,
      },
    });

    console.log(`[Facebook Webhook] Stored message from ${sanitizeForLog(sender.id)}`);
  } catch (error) {
    console.error('[Facebook Webhook] Messenger webhook error:', error);
  }
}
