/**
 * Facebook Webhook Manager
 * 
 * Manages Facebook webhook subscriptions for the integration.
 * Handles automatic subscription to required events (orders, messages, etc.)
 * 
 * Required Webhook Fields:
 * - orders: commerce_order events
 * - messages: page messaging events
 * - feed: catalog updates
 * 
 * @module lib/integrations/facebook/webhook-manager
 * @see https://developers.facebook.com/docs/graph-api/webhooks/
 */

import { createFacebookClient, FacebookAPIError } from './graph-api-client';
import { FACEBOOK_CONFIG } from './constants';
import { decrypt } from './encryption';
import { prisma } from '@/lib/prisma';

/**
 * Webhook field types that can be subscribed to
 */
export type WebhookField =
  | 'commerce_order'
  | 'messages'
  | 'messaging_postbacks'
  | 'messaging_optins'
  | 'messaging_account_linking'
  | 'feed'
  | 'live_videos';

/**
 * Webhook subscription status
 */
export interface WebhookSubscription {
  object: string;
  fields: WebhookField[];
  active: boolean;
  callback_url?: string;
}

/**
 * Webhook subscription result
 */
export interface SubscriptionResult {
  success: boolean;
  subscribed: WebhookField[];
  failed: WebhookField[];
  errors: Array<{ field: string; error: string }>;
}

/**
 * Webhook Manager Service
 * 
 * Manages webhook subscriptions for a Facebook integration
 */
export class WebhookManager {
  private pageId: string;
  private accessToken: string;
  private appSecret: string;

  constructor(pageId: string, accessToken: string, appSecret?: string) {
    this.pageId = pageId;
    this.accessToken = accessToken;
    this.appSecret = appSecret || FACEBOOK_CONFIG.APP_SECRET;
  }

  /**
   * Subscribe to webhook fields for the page
   * 
   * NOTE: Some webhook fields like 'commerce_order' require app-level subscriptions
   * configured in the Facebook App Dashboard, not page-level subscriptions.
   * 
   * Page-level webhooks (can be subscribed via API):
   * - messages, messaging_postbacks, messaging_optins, feed
   * 
   * App-level webhooks (must be configured in Facebook Developer Console):
   * - commerce_order (requires Commerce Account and app review)
   * 
   * @param fields - Array of webhook fields to subscribe to
   * @returns Subscription result with success/failure details
   * 
   * @example
   * ```typescript
   * const manager = new WebhookManager(pageId, accessToken);
   * const result = await manager.subscribe(['messages']);
   * ```
   */
  async subscribe(fields: WebhookField[]): Promise<SubscriptionResult> {
    const subscribed: WebhookField[] = [];
    const failed: WebhookField[] = [];
    const errors: Array<{ field: string; error: string }> = [];

    const client = createFacebookClient({
      accessToken: this.accessToken,
      appSecret: this.appSecret,
    });

    // Separate app-level and page-level webhooks
    const appLevelFields = ['commerce_order'];
    const pageLevelFields = fields.filter(f => !appLevelFields.includes(f));
    const skippedAppFields = fields.filter(f => appLevelFields.includes(f));

    // Warn about app-level webhooks
    for (const field of skippedAppFields) {
      console.warn(`[WebhookManager] '${field}' is an app-level webhook and must be configured in the Facebook Developer Console.`);
      console.warn(`[WebhookManager] Go to: developers.facebook.com/apps > Webhooks > Page subscriptions > ${field}`);
      errors.push({
        field,
        error: `'${field}' requires app-level configuration in Facebook Developer Console, not API subscription.`,
      });
    }

    // Subscribe to page-level fields
    for (const field of pageLevelFields) {
      try {
        // Subscribe page to webhook field
        await client.post(`/${this.pageId}/subscribed_apps`, {
          subscribed_fields: field,
        });

        subscribed.push(field);
        console.log(`✓ Subscribed to ${field} webhook`);
      } catch (error) {
        failed.push(field);
        const errorMessage = error instanceof FacebookAPIError
          ? `${error.message} (Code: ${error.code})`
          : error instanceof Error
          ? error.message
          : 'Unknown error';

        errors.push({ field, error: errorMessage });
        console.error(`✗ Failed to subscribe to ${field}:`, errorMessage);
      }
    }

    return {
      success: failed.length === 0 && skippedAppFields.length === 0,
      subscribed,
      failed: [...failed, ...skippedAppFields],
      errors,
    };
  }

  /**
   * Unsubscribe from webhook fields
   * 
   * @param fields - Array of webhook fields to unsubscribe from
   */
  async unsubscribe(fields: WebhookField[]): Promise<SubscriptionResult> {
    const subscribed: WebhookField[] = [];
    const failed: WebhookField[] = [];
    const errors: Array<{ field: string; error: string }> = [];

    const client = createFacebookClient({
      accessToken: this.accessToken,
      appSecret: this.appSecret,
    });

    for (const field of fields) {
      try {
        // Remove subscription by subscribing with empty fields
        await client.delete(`/${this.pageId}/subscribed_apps`, {
          subscribed_fields: field,
        });

        subscribed.push(field);
        console.log(`✓ Unsubscribed from ${field} webhook`);
      } catch (error) {
        failed.push(field);
        const errorMessage = error instanceof FacebookAPIError
          ? `${error.message} (Code: ${error.code})`
          : error instanceof Error
          ? error.message
          : 'Unknown error';

        errors.push({ field, error: errorMessage });
        console.error(`✗ Failed to unsubscribe from ${field}:`, errorMessage);
      }
    }

    return {
      success: failed.length === 0,
      subscribed,
      failed,
      errors,
    };
  }

  /**
   * Get current webhook subscriptions for the page
   * 
   * @returns Array of currently subscribed webhook fields
   */
  async getSubscriptions(): Promise<WebhookSubscription | null> {
    try {
      const client = createFacebookClient({
        accessToken: this.accessToken,
        appSecret: this.appSecret,
      });

      const response = await client.get<{
        data: Array<{
          object: string;
          fields: Array<{ name: string; version: string }>;
          callback_url?: string;
        }>;
      }>(`/${this.pageId}/subscribed_apps`);

      if (!response.data || response.data.length === 0) {
        return null;
      }

      const subscription = response.data[0];
      const fields = subscription.fields.map(f => f.name as WebhookField);

      return {
        object: subscription.object,
        fields,
        active: true,
        callback_url: subscription.callback_url,
      };
    } catch (error) {
      console.error('Failed to get webhook subscriptions:', error);
      return null;
    }
  }

  /**
   * Subscribe to all required webhook fields for the integration
   * 
   * NOTE: Order import relies on polling (not webhooks) because:
   * 1. commerce_order webhooks require app-level configuration  
   * 2. Facebook does not guarantee webhook delivery
   * 3. Polling is the recommended fallback per Facebook docs
   * 
   * @param enableMessenger - Whether to subscribe to messenger events
   * @param enableOrders - Whether order import is enabled (uses polling, not webhooks)
   */
  static async subscribeAll(
    integrationId: string,
    enableMessenger = true,
    enableOrders = true
  ): Promise<SubscriptionResult> {
    try {
      // Get integration
      const integration = await prisma.facebookIntegration.findUnique({
        where: { id: integrationId },
      });

      if (!integration) {
        throw new Error('Integration not found');
      }

      // Decrypt access token
      const accessToken = decrypt(integration.accessToken);
      
      const manager = new WebhookManager(
        integration.pageId,
        accessToken
      );

      // Determine fields to subscribe based on settings
      // NOTE: We only subscribe to page-level webhooks here
      // commerce_order uses polling instead of webhooks
      const fields: WebhookField[] = [];

      if (enableMessenger && integration.messengerEnabled) {
        fields.push('messages', 'messaging_postbacks');
      }

      // Always subscribe to feed for catalog updates
      fields.push('feed');

      // Note: Order polling is handled separately by OrderPollingService
      // We don't try to subscribe to commerce_order via API
      if (enableOrders && integration.orderImportEnabled) {
        console.log('[WebhookManager] Order import enabled - using polling mechanism (not webhooks)');
        console.log('[WebhookManager] Orders will be fetched via OrderPollingService.pollOrders()');
      }

      // Subscribe to page-level fields
      const result = await manager.subscribe(fields);

      // Update integration with subscription status
      await prisma.facebookIntegration.update({
        where: { id: integrationId },
        data: {
          lastSyncAt: new Date(),
          lastError: result.success ? null : `Webhook subscription errors: ${result.failed.join(', ')}`,
          errorCount: result.success ? 0 : integration.errorCount + 1,
        },
      });

      return result;
    } catch (error) {
      console.error('Failed to subscribe to webhooks:', error);
      return {
        success: false,
        subscribed: [],
        failed: [],
        errors: [{
          field: 'all',
          error: error instanceof Error ? error.message : 'Unknown error',
        }],
      };
    }
  }

  /**
   * Verify webhook endpoint is properly configured
   * 
   * Tests that the webhook endpoint responds correctly to verification requests
   */
  static async verifyEndpoint(
    callbackUrl: string,
    verifyToken: string
  ): Promise<boolean> {
    try {
      const challenge = Math.random().toString(36).substring(7);
      const url = new URL(callbackUrl);
      url.searchParams.set('hub.mode', 'subscribe');
      url.searchParams.set('hub.challenge', challenge);
      url.searchParams.set('hub.verify_token', verifyToken);

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'User-Agent': 'Facebook/Webhook-Verification',
        },
      });

      if (!response.ok) {
        console.error('Webhook verification failed:', response.status, response.statusText);
        return false;
      }

      const body = await response.text();
      return body === challenge;
    } catch (error) {
      console.error('Webhook verification error:', error);
      return false;
    }
  }
}

/**
 * Helper function to setup webhooks for a new integration
 * 
 * @param integrationId - Facebook integration ID
 */
export async function setupWebhooksForIntegration(
  integrationId: string
): Promise<SubscriptionResult> {
  console.log('Setting up webhooks for integration:', integrationId);

  // Subscribe to all required fields
  const result = await WebhookManager.subscribeAll(
    integrationId,
    true, // Enable messenger
    true  // Enable orders
  );

  if (result.success) {
    console.log('✓ All webhooks subscribed successfully');
  } else {
    console.error('✗ Some webhook subscriptions failed:', result.failed);
  }

  return result;
}

