/**
 * Facebook Order Polling Service
 * 
 * Polls Facebook Commerce Manager for new orders at regular intervals.
 * Facebook Commerce Platform does NOT support webhooks for commerce_order events.
 * 
 * Polling Mechanism:
 * - Polls for orders in CREATED state
 * - Acknowledges orders (moves to IN_PROGRESS)
 * - Imports orders to StormCom system
 * - Supports pagination for high-volume stores
 * 
 * @module lib/integrations/facebook/order-polling-service
 * @see https://developers.facebook.com/docs/commerce-platform/order-management
 */

import { prisma } from '@/lib/prisma';
import { OrderImportService } from './order-import-service';
import { decrypt } from './encryption';
import crypto from 'crypto';

// =============================================================================
// CONSTANTS
// =============================================================================

const GRAPH_API_VERSION = 'v24.0';
const GRAPH_API_BASE_URL = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

/**
 * Recommended polling intervals by store volume
 */
export const POLLING_INTERVALS = {
  LOW_VOLUME: 15 * 60 * 1000,    // 15 minutes
  MEDIUM_VOLUME: 10 * 60 * 1000,  // 10 minutes
  HIGH_VOLUME: 5 * 60 * 1000,     // 5 minutes
} as const;

// =============================================================================
// INTERFACES
// =============================================================================

export interface OrderPollingConfig {
  /** Maximum orders to fetch per poll (pagination limit) */
  limit?: number;
  /** Whether to auto-acknowledge orders after import */
  autoAcknowledge?: boolean;
  /** Timeout for HTTP requests in milliseconds */
  timeout?: number;
}

export interface OrderPollingResult {
  success: boolean;
  ordersFound: number;
  ordersImported: number;
  ordersSkipped: number;
  ordersFailed: number;
  errors: Array<{
    orderId: string;
    error: string;
  }>;
  duration: number;
}

export interface FacebookOrderListResponse {
  data: Array<{
    id: string;
    order_status: {
      state: string;
    };
    created: string;
    [key: string]: unknown;
  }>;
  paging?: {
    cursors: {
      before: string;
      after: string;
    };
    next?: string;
  };
}

// =============================================================================
// ORDER POLLING SERVICE
// =============================================================================

export class OrderPollingService {
  /**
   * Poll Facebook for new orders and import them
   */
  static async pollOrders(
    integrationId: string,
    config: OrderPollingConfig = {}
  ): Promise<OrderPollingResult> {
    const startTime = Date.now();
    const result: OrderPollingResult = {
      success: false,
      ordersFound: 0,
      ordersImported: 0,
      ordersSkipped: 0,
      ordersFailed: 0,
      errors: [],
      duration: 0,
    };

    try {
      // Get integration with store
      const integration = await prisma.facebookIntegration.findUnique({
        where: { id: integrationId },
        include: { Store: true },
      });

      if (!integration) {
        throw new Error('Integration not found');
      }

      if (!integration.isActive) {
        throw new Error('Integration is not active');
      }

      if (!integration.orderImportEnabled) {
        throw new Error('Order import is disabled');
      }

      // Decrypt access token with error handling
      let accessToken: string;
      try {
        accessToken = decrypt(integration.accessToken);
      } catch (error) {
        console.error('[OrderPollingService] Failed to decrypt access token:', error);
        throw new Error('Invalid or corrupted access token. Please reconnect your Facebook integration.');
      }

      // Get Commerce Manager ID (CMS ID)
      // First check if we have a stored commerceAccountId in the database
      let cmsId: string | null = integration.commerceAccountId || null;
      
      if (cmsId) {
        console.log('[OrderPollingService] Using stored Commerce Account ID:', cmsId);
      } else {
        // Try to fetch from Facebook Graph API
        try {
          cmsId = await this.getCommerceManagerId(integration.pageId, accessToken);
          
          // If we found one, save it to the database for future use
          if (cmsId) {
            await prisma.facebookIntegration.update({
              where: { id: integration.id },
              data: { commerceAccountId: cmsId },
            });
            console.log('[OrderPollingService] Saved Commerce Account ID to database:', cmsId);
          }
        } catch (cmsError) {
          // Re-throw with more context
          throw new Error(
            `Commerce Manager setup error: ${cmsError instanceof Error ? cmsError.message : String(cmsError)}`
          );
        }
      }

      if (!cmsId) {
        throw new Error(
          'Commerce Manager not configured. Your Facebook Page must have a Commerce Account ' +
          '(Facebook Shop or Instagram Shopping) set up in Meta Business Suite. ' +
          'Go to: business.facebook.com > Commerce Manager to create a shop.'
        );
      }

      // Fetch orders from Facebook
      const orders = await this.fetchOrders(
        cmsId,
        accessToken,
        config.limit || 50
      );

      result.ordersFound = orders.length;

      if (orders.length === 0) {
        result.success = true;
        return result;
      }

      // Initialize order import service
      const importService = new OrderImportService(
        integration.id,
        integration.storeId,
        accessToken
      );

      // Process each order
      for (const order of orders) {
        try {
          // Import order to StormCom
          const importResult = await importService.importOrder(order.id);

          if (importResult.skipped) {
            result.ordersSkipped++;
          } else if (importResult.success) {
            result.ordersImported++;

            // Auto-acknowledge if configured
            if (config.autoAcknowledge !== false) {
              await this.acknowledgeOrder(order.id, accessToken);
            }
          } else {
            result.ordersFailed++;
            result.errors.push({
              orderId: order.id,
              error: importResult.error || 'Unknown error',
            });
          }
        } catch (error) {
          result.ordersFailed++;
          result.errors.push({
            orderId: order.id,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      // Update integration metrics
      await prisma.facebookIntegration.update({
        where: { id: integration.id },
        data: {
          lastSyncAt: new Date(),
          updatedAt: new Date(),
        },
      });

      result.success = true;
    } catch (error) {
      console.error('[OrderPollingService] Polling error:', error);
      result.errors.push({
        orderId: 'POLLING',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    } finally {
      result.duration = Date.now() - startTime;
    }

    return result;
  }

  /**
   * Fetch orders from Facebook Commerce Manager
   */
  private static async fetchOrders(
    cmsId: string,
    accessToken: string,
    limit: number = 50
  ): Promise<FacebookOrderListResponse['data']> {
    try {
      const url = new URL(`${GRAPH_API_BASE_URL}/${cmsId}/commerce_orders`);
      url.searchParams.set('state', 'CREATED'); // Only fetch new orders
      url.searchParams.set('limit', limit.toString());
      url.searchParams.set('access_token', accessToken);
      url.searchParams.set('fields', 'id,order_status,created,buyer_details,items');

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`
        );
      }

      const data: FacebookOrderListResponse = await response.json();

      // Handle pagination (if needed, fetch more pages)
      const allOrders = data.data || [];

      // For now, we'll handle first page only
      // TODO: Implement pagination for high-volume stores

      return allOrders;
    } catch (error) {
      console.error('[OrderPollingService] Fetch orders error:', error);
      throw error;
    }
  }

  /**
   * Acknowledge order with Facebook
   * This moves the order from CREATED to IN_PROGRESS state
   */
  private static async acknowledgeOrder(
    orderId: string,
    accessToken: string
  ): Promise<void> {
    try {
      const url = `${GRAPH_API_BASE_URL}/${orderId}/acknowledge_order`;
      const idempotencyKey = crypto.randomUUID();

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          idempotency_key: idempotencyKey,
          access_token: accessToken,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error?.message || `Failed to acknowledge order ${orderId}`
        );
      }

      console.log(`[OrderPollingService] Acknowledged order ${orderId}`);
    } catch (error) {
      console.error(`[OrderPollingService] Acknowledge error for ${orderId}:`, error);
      throw error;
    }
  }

  /**
   * Get Commerce Manager ID from Facebook Page
   * 
   * Requirements:
   * - Page must have Commerce Account set up in Meta Business Suite
   * - Access token must have commerce_account_read_orders permission
   * - Page must be linked to a Commerce account
   */
  private static async getCommerceManagerId(
    pageId: string,
    accessToken: string
  ): Promise<string | null> {
    try {
      const url = `${GRAPH_API_BASE_URL}/${pageId}?fields=commerce_merchant_settings&access_token=${accessToken}`;

      console.log('[OrderPollingService] Fetching Commerce Manager ID for page:', pageId);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.error?.message || `HTTP ${response.status}`;
        const errorCode = data.error?.code;
        
        console.error('[OrderPollingService] Failed to fetch CMS ID:', {
          pageId,
          errorCode,
          errorMessage,
        });
        
        // Provide specific error messages based on error code
        if (errorCode === 200 || errorCode === 10) {
          throw new Error(
            'Missing permissions: Your Facebook app needs commerce_account_read_orders permission. ' +
            'Please submit for App Review in the Facebook Developer Console.'
          );
        }
        if (errorCode === 190) {
          throw new Error(
            'Invalid or expired access token. Please reconnect your Facebook integration.'
          );
        }
        
        return null;
      }

      const cmsId = data.commerce_merchant_settings?.id;

      if (!cmsId) {
        console.warn('[OrderPollingService] No Commerce Manager ID found for page:', pageId);
        console.warn('[OrderPollingService] This page may not have a Commerce Account set up.');
        console.warn('[OrderPollingService] To fix: Go to Meta Business Suite > Commerce Manager and set up your shop.');
        return null;
      }

      console.log('[OrderPollingService] Found Commerce Manager ID:', cmsId);
      return cmsId;
    } catch (error) {
      console.error('[OrderPollingService] Get CMS ID error:', error);
      throw error;
    }
  }

  /**
   * Batch acknowledge multiple orders (for high-volume stores)
   * Can acknowledge up to 100 orders in a single request
   */
  static async batchAcknowledgeOrders(
    cmsId: string,
    orderIds: string[],
    accessToken: string
  ): Promise<{ success: boolean; acknowledged: number; failed: number }> {
    try {
      const url = `${GRAPH_API_BASE_URL}/${cmsId}/acknowledge_orders_batch`;
      const idempotencyKey = crypto.randomUUID();

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          idempotency_key: idempotencyKey,
          orders: orderIds.map((id) => ({ id })),
          access_token: accessToken,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error?.message || 'Batch acknowledgement failed'
        );
      }

      const result = await response.json();

      return {
        success: true,
        acknowledged: result.success_count || 0,
        failed: result.error_count || 0,
      };
    } catch (error) {
      console.error('[OrderPollingService] Batch acknowledge error:', error);
      return {
        success: false,
        acknowledged: 0,
        failed: orderIds.length,
      };
    }
  }

  /**
   * Poll all active integrations (for cron job)
   */
  static async pollAllActiveIntegrations(): Promise<{
    total: number;
    successful: number;
    failed: number;
    results: Array<{
      integrationId: string;
      pageName: string;
      result: OrderPollingResult;
    }>;
  }> {
    const integrations = await prisma.facebookIntegration.findMany({
      where: {
        isActive: true,
        orderImportEnabled: true,
      },
    });

    const results: Array<{
      integrationId: string;
      pageName: string;
      result: OrderPollingResult;
    }> = [];

    let successful = 0;
    let failed = 0;

    for (const integration of integrations) {
      try {
        const result = await this.pollOrders(integration.id, {
          autoAcknowledge: true,
          limit: 50,
        });

        results.push({
          integrationId: integration.id,
          pageName: integration.pageName,
          result,
        });

        if (result.success) {
          successful++;
        } else {
          failed++;
        }
      } catch (error) {
        console.error(
          `[OrderPollingService] Failed to poll ${integration.pageName}:`,
          error
        );
        failed++;
      }
    }

    return {
      total: integrations.length,
      successful,
      failed,
      results,
    };
  }
}

