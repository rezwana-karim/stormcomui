/**
 * Facebook Order Status Sync Service
 * 
 * Handles bi-directional order status synchronization between StormCom and Facebook.
 * Updates Facebook when StormCom order status changes (shipped, delivered, cancelled).
 * 
 * @module lib/integrations/facebook/order-status-sync
 * @see https://developers.facebook.com/docs/commerce-platform/order-management
 */

import { prisma } from '@/lib/prisma';
import { createFacebookClient, FacebookAPIError } from './graph-api-client';
import { decrypt } from './encryption';

/**
 * Facebook order status values
 */
export type FacebookOrderStatus =
  | 'CREATED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUNDED';

/**
 * Fulfillment status for Facebook orders
 */
export interface FacebookFulfillmentUpdate {
  tracking_number?: string;
  carrier?: string;
  shipping_method?: string;
  shipped_at?: Date;
  delivered_at?: Date;
}

/**
 * Order status sync result
 */
export interface OrderStatusSyncResult {
  success: boolean;
  facebookOrderId?: string;
  status?: FacebookOrderStatus;
  error?: string;
}

/**
 * Order Status Sync Service
 * 
 * Syncs order status updates from StormCom to Facebook
 */
export class OrderStatusSyncService {
  private integrationId: string;
  private accessToken: string;
  private appSecret: string;

  constructor(integrationId: string, accessToken: string, appSecret: string) {
    this.integrationId = integrationId;
    this.accessToken = accessToken;
    this.appSecret = appSecret;
  }

  /**
   * Update order status on Facebook
   * 
   * @param facebookOrderId - Facebook order ID
   * @param status - New order status
   * @param fulfillmentData - Optional fulfillment/shipping data
   */
  async updateOrderStatus(
    facebookOrderId: string,
    status: FacebookOrderStatus,
    fulfillmentData?: FacebookFulfillmentUpdate
  ): Promise<OrderStatusSyncResult> {
    try {
      const client = createFacebookClient({
        accessToken: this.accessToken,
        appSecret: this.appSecret,
      });

      // Prepare update data
      const updateData: Record<string, unknown> = {
        order_status: status,
      };

      // Add fulfillment data if provided
      if (fulfillmentData) {
        if (fulfillmentData.tracking_number) {
          updateData.tracking_number = fulfillmentData.tracking_number;
        }
        if (fulfillmentData.carrier) {
          updateData.carrier = fulfillmentData.carrier;
        }
        if (fulfillmentData.shipping_method) {
          updateData.shipping_method = fulfillmentData.shipping_method;
        }
        if (fulfillmentData.shipped_at) {
          updateData.shipped_at = Math.floor(fulfillmentData.shipped_at.getTime() / 1000);
        }
        if (fulfillmentData.delivered_at) {
          updateData.delivered_at = Math.floor(fulfillmentData.delivered_at.getTime() / 1000);
        }
      }

      // Update order on Facebook
      await client.post(`/${facebookOrderId}`, updateData);

      console.log(`✓ Updated Facebook order ${facebookOrderId} to status: ${status}`);

      return {
        success: true,
        facebookOrderId,
        status,
      };
    } catch (error) {
      const errorMessage = error instanceof FacebookAPIError
        ? `${error.message} (Code: ${error.code})`
        : error instanceof Error
        ? error.message
        : 'Unknown error';

      console.error(`✗ Failed to update Facebook order ${facebookOrderId}:`, errorMessage);

      return {
        success: false,
        facebookOrderId,
        error: errorMessage,
      };
    }
  }

  /**
   * Mark order as shipped on Facebook
   * 
   * @param facebookOrderId - Facebook order ID
   * @param trackingNumber - Shipping tracking number
   * @param carrier - Carrier name (e.g., USPS, FedEx, UPS)
   * @param shippedAt - Shipping date
   */
  async markOrderAsShipped(
    facebookOrderId: string,
    trackingNumber?: string,
    carrier?: string,
    shippedAt?: Date
  ): Promise<OrderStatusSyncResult> {
    return this.updateOrderStatus(facebookOrderId, 'SHIPPED', {
      tracking_number: trackingNumber,
      carrier: carrier,
      shipped_at: shippedAt || new Date(),
    });
  }

  /**
   * Mark order as delivered on Facebook
   * 
   * @param facebookOrderId - Facebook order ID
   * @param deliveredAt - Delivery date
   */
  async markOrderAsDelivered(
    facebookOrderId: string,
    deliveredAt?: Date
  ): Promise<OrderStatusSyncResult> {
    return this.updateOrderStatus(facebookOrderId, 'COMPLETED', {
      delivered_at: deliveredAt || new Date(),
    });
  }

  /**
   * Cancel order on Facebook
   * 
   * @param facebookOrderId - Facebook order ID
   */
  async cancelOrder(facebookOrderId: string): Promise<OrderStatusSyncResult> {
    return this.updateOrderStatus(facebookOrderId, 'CANCELLED');
  }

  /**
   * Refund order on Facebook
   * 
   * @param facebookOrderId - Facebook order ID
   */
  async refundOrder(facebookOrderId: string): Promise<OrderStatusSyncResult> {
    return this.updateOrderStatus(facebookOrderId, 'REFUNDED');
  }

  /**
   * Sync StormCom order status to Facebook
   * 
   * Maps StormCom order status to Facebook status and syncs
   * 
   * @param orderId - StormCom order ID
   */
  static async syncOrderToFacebook(orderId: string): Promise<OrderStatusSyncResult> {
    try {
      // Get order with Facebook mapping
      const order = await prisma.Order.findUnique({
        where: { id: orderId },
        include: {
          facebookOrder: true,
          store: {
            include: {
              facebookIntegration: true,
            },
          },
          fulfillments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      });

      if (!order) {
        return {
          success: false,
          error: 'Order not found',
        };
      }

      if (!order.facebookOrder) {
        return {
          success: false,
          error: 'Order is not from Facebook',
        };
      }

      const integration = order.store.facebookIntegration;

      if (!integration || !integration.isActive) {
        return {
          success: false,
          error: 'Facebook integration not active',
        };
      }

      // Decrypt access token
      const accessToken = decrypt(integration.accessToken);
      const appSecret = process.env.FACEBOOK_APP_SECRET || '';

      const service = new OrderStatusSyncService(
        integration.id,
        accessToken,
        appSecret
      );

      // Map StormCom status to Facebook status
      const facebookOrderId = order.facebookOrder.facebookOrderId;
      let result: OrderStatusSyncResult;

      switch (order.status) {
        case 'PENDING':
        case 'PROCESSING':
          result = await service.updateOrderStatus(facebookOrderId, 'PROCESSING');
          break;

        case 'SHIPPED':
          // Get latest fulfillment data
          const fulfillment = order.fulfillments[0];
          result = await service.markOrderAsShipped(
            facebookOrderId,
            fulfillment?.trackingNumber || undefined,
            fulfillment?.carrier || undefined,
            fulfillment?.shippedAt || undefined
          );
          break;

        case 'DELIVERED':
          result = await service.markOrderAsDelivered(
            facebookOrderId,
            order.updatedAt
          );
          break;

        case 'CANCELED':
          result = await service.cancelOrder(facebookOrderId);
          break;

        case 'REFUNDED':
          result = await service.refundOrder(facebookOrderId);
          break;

        default:
          result = {
            success: false,
            error: `Unsupported order status: ${order.status}`,
          };
      }

      // Update sync status in database
      if (result.success) {
        await prisma.facebookOrder.update({
          where: { id: order.facebookOrder.id },
          data: {
            orderStatus: result.status || order.status,
            updatedAt: new Date(),
          },
        });
      }

      return result;
    } catch (error) {
      console.error('Failed to sync order to Facebook:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Batch sync multiple orders to Facebook
   * 
   * @param orderIds - Array of StormCom order IDs
   */
  static async batchSyncOrders(orderIds: string[]): Promise<{
    successCount: number;
    errorCount: number;
    results: OrderStatusSyncResult[];
  }> {
    const results: OrderStatusSyncResult[] = [];
    let successCount = 0;
    let errorCount = 0;

    for (const orderId of orderIds) {
      const result = await this.syncOrderToFacebook(orderId);
      results.push(result);

      if (result.success) {
        successCount++;
      } else {
        errorCount++;
      }
    }

    return {
      successCount,
      errorCount,
      results,
    };
  }
}

/**
 * Webhook handler for StormCom order updates
 * 
 * Call this function when an order status changes in StormCom
 * to automatically sync to Facebook
 * 
 * @param orderId - StormCom order ID
 */
export async function handleOrderStatusChange(orderId: string): Promise<void> {
  try {
    console.log('Syncing order status to Facebook:', orderId);
    const result = await OrderStatusSyncService.syncOrderToFacebook(orderId);

    if (result.success) {
      console.log('✓ Order status synced successfully');
    } else {
      console.error('✗ Order status sync failed:', result.error);
    }
  } catch (error) {
    console.error('Order status sync error:', error);
  }
}

