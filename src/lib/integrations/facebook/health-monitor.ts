/**
 * Facebook Integration Health Monitor
 * 
 * Monitors the health of Facebook integrations and provides status insights.
 * Tracks sync status, error rates, token validity, and webhook status.
 * 
 * @module lib/integrations/facebook/health-monitor
 */

import { prisma } from '@/lib/prisma';
import { validateToken } from './oauth-service';
import { decrypt } from './encryption';

/**
 * Health status levels
 */
export type HealthStatus = 'healthy' | 'warning' | 'error' | 'inactive';

/**
 * Health check result
 */
export interface HealthCheckResult {
  status: HealthStatus;
  message: string;
  details: {
    tokenValid: boolean;
    tokenExpiresIn?: number;
    lastSyncAge?: number;
    errorCount: number;
    lastError?: string;
    webhooksActive: boolean;
    catalogId?: string;
    productCount: number;
    orderCount: number;
    messageCount: number;
  };
  recommendations: string[];
}

/**
 * Integration Health Monitor Service
 */
export class IntegrationHealthMonitor {
  private integrationId: string;

  constructor(integrationId: string) {
    this.integrationId = integrationId;
  }

  /**
   * Run comprehensive health check
   * 
   * @returns Health check result with status and recommendations
   */
  async checkHealth(): Promise<HealthCheckResult> {
    const integration = await prisma.facebookIntegration.findUnique({
      where: { id: this.integrationId },
      include: {
        facebookProducts: {
          select: { id: true },
        },
        orders: {
          select: { id: true },
          where: {
            createdAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
            },
          },
        },
        conversations: {
          select: { id: true },
          where: {
            createdAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
            },
          },
        },
      },
    });

    if (!integration) {
      return {
        status: 'error',
        message: 'Integration not found',
        details: {
          tokenValid: false,
          errorCount: 0,
          webhooksActive: false,
          productCount: 0,
          orderCount: 0,
          messageCount: 0,
        },
        recommendations: ['Integration does not exist or has been deleted'],
      };
    }

    // Check if integration is active
    if (!integration.isActive) {
      return {
        status: 'inactive',
        message: 'Integration is inactive',
        details: {
          tokenValid: false,
          errorCount: integration.errorCount,
          lastError: integration.lastError || undefined,
          webhooksActive: false,
          catalogId: integration.catalogId || undefined,
          productCount: integration.facebookProducts.length,
          orderCount: integration.orders.length,
          messageCount: integration.conversations.length,
        },
        recommendations: ['Reactivate the integration to resume syncing'],
      };
    }

    const recommendations: string[] = [];
    let status: HealthStatus = 'healthy';
    let message = 'Integration is healthy and working properly';

    // Check token validity
    let tokenValid = false;
    let tokenExpiresIn: number | undefined;
    
    try {
      const accessToken = decrypt(integration.accessToken);
      const tokenInfo = await validateToken(accessToken);
      tokenValid = tokenInfo.is_valid;
      
      if (tokenInfo.expires_at) {
        tokenExpiresIn = Math.floor((tokenInfo.expires_at * 1000 - Date.now()) / (24 * 60 * 60 * 1000)); // Days
        
        if (tokenExpiresIn < 7) {
          recommendations.push('Access token expires soon. Consider refreshing it.');
          status = 'warning';
        }
      }
    } catch (_error) {
      tokenValid = false;
      recommendations.push('Failed to validate access token. Token may be invalid or expired.');
      status = 'error';
      message = 'Token validation failed';
    }

    // Check last sync age
    let lastSyncAge: number | undefined;
    if (integration.lastSyncAt) {
      lastSyncAge = Math.floor((Date.now() - integration.lastSyncAt.getTime()) / (60 * 1000)); // Minutes
      
      if (lastSyncAge > 60) {
        recommendations.push('No sync activity in the last hour. Check if auto-sync is enabled.');
        if (status === 'healthy') {
          status = 'warning';
        }
      }
    } else {
      recommendations.push('No sync has been performed yet. Try syncing products to Facebook.');
      if (status === 'healthy') {
        status = 'warning';
      }
    }

    // Check error count
    if (integration.errorCount > 5) {
      recommendations.push('High error count detected. Review error logs and resolve issues.');
      status = 'error';
      message = 'Multiple errors detected';
    } else if (integration.errorCount > 0) {
      if (status === 'healthy') {
        status = 'warning';
        message = 'Some errors detected';
      }
    }

    // Check catalog
    if (!integration.catalogId) {
      recommendations.push('No product catalog created. Create a catalog to start syncing products.');
      if (status === 'healthy') {
        status = 'warning';
      }
    }

    // Check product count
    if (integration.facebookProducts.length === 0) {
      recommendations.push('No products synced yet. Sync your products to the Facebook catalog.');
      if (status === 'healthy') {
        status = 'warning';
      }
    }

    // Check order polling status
    // Note: Facebook Commerce does NOT support webhooks for commerce_order events
    // Orders are retrieved via polling mechanism
    const orderPollingEnabled = integration.orderImportEnabled;
    
    if (!orderPollingEnabled) {
      recommendations.push('Order import is disabled. Enable it to start polling for Facebook orders.');
    } else {
      // Check if polling is recent
      if (integration.lastSyncAt) {
        const  timeSinceLastPoll = Math.floor((Date.now() - integration.lastSyncAt.getTime()) / (60 * 1000));
        if (timeSinceLastPoll > 20) {
          recommendations.push(`Order polling hasn't run recently (${timeSinceLastPoll} minutes ago). Consider running manual poll.`);
          if (status === 'healthy') {
            status = 'warning';
          }
        }
      }
    }

    // Build health check result
    return {
      status,
      message,
      details: {
        tokenValid,
        tokenExpiresIn,
        lastSyncAge,
        errorCount: integration.errorCount,
        lastError: integration.lastError || undefined,
        webhooksActive: orderPollingEnabled, // Represents order polling status, not actual webhooks
        catalogId: integration.catalogId || undefined,
        productCount: integration.facebookProducts.length,
        orderCount: integration.orders.length,
        messageCount: integration.conversations.length,
      },
      recommendations,
    };
  }

  /**
   * Get integration statistics
   * 
   * @returns Statistics about the integration
   */
  async getStatistics() {
    const integration = await prisma.facebookIntegration.findUnique({
      where: { id: this.integrationId },
      include: {
        facebookProducts: {
          select: {
            id: true,
            lastSyncAt: true,
            lastSyncError: true,
          },
        },
        inventorySnapshots: {
          select: {
            id: true,
            lastSyncAt: true,
            pendingSync: true,
          },
        },
        orders: {
          select: {
            id: true,
            importStatus: true,
            orderStatus: true,
            createdAt: true,
          },
          where: {
            createdAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
            },
          },
        },
        conversations: {
          select: {
            id: true,
            unreadCount: true,
            lastMessageAt: true,
          },
        },
      },
    });

    if (!integration) {
      return null;
    }

    const now = Date.now();
    const productsWithErrors = integration.facebookProducts.filter(p => p.lastSyncError).length;
    const productsNeedingSync = integration.inventorySnapshots.filter(s => s.pendingSync).length;
    const recentOrders = integration.orders.length;
    const pendingOrders = integration.orders.filter(o => o.importStatus === 'pending').length;
    const unreadMessages = integration.conversations.reduce((sum, c) => sum + c.unreadCount, 0);
    const lastProductSync = integration.facebookProducts.reduce((latest, p) => {
      if (!p.lastSyncAt) return latest;
      return p.lastSyncAt.getTime() > latest ? p.lastSyncAt.getTime() : latest;
    }, 0);

    return {
      totalProducts: integration.facebookProducts.length,
      productsWithErrors,
      productsNeedingSync,
      lastProductSyncAge: lastProductSync ? Math.floor((now - lastProductSync) / (60 * 1000)) : null,
      recentOrders,
      pendingOrders,
      totalConversations: integration.conversations.length,
      unreadMessages,
      autoSyncEnabled: integration.autoSyncEnabled,
      syncInterval: integration.syncInterval,
      catalogId: integration.catalogId,
      messengerEnabled: integration.messengerEnabled,
      orderImportEnabled: integration.orderImportEnabled,
    };
  }

  /**
   * Reset error count
   * 
   * Useful after resolving issues
   */
  async resetErrors(): Promise<void> {
    await prisma.facebookIntegration.update({
      where: { id: this.integrationId },
      data: {
        errorCount: 0,
        lastError: null,
      },
    });
  }

  /**
   * Check multiple integrations and return unhealthy ones
   * 
   * @param storeIds - Optional array of store IDs to check
   * @returns Array of unhealthy integrations with their status
   */
  static async checkAllIntegrations(storeIds?: string[]): Promise<Array<{
    integrationId: string;
    storeId: string;
    status: HealthStatus;
    message: string;
  }>> {
    const where = storeIds ? { storeId: { in: storeIds } } : {};
    
    const integrations = await prisma.facebookIntegration.findMany({
      where,
      select: {
        id: true,
        storeId: true,
        isActive: true,
        errorCount: true,
        lastError: true,
      },
    });

    const results: Array<{
      integrationId: string;
      storeId: string;
      status: HealthStatus;
      message: string;
    }> = [];

    for (const integration of integrations) {
      const monitor = new IntegrationHealthMonitor(integration.id);
      const health = await monitor.checkHealth();

      if (health.status !== 'healthy') {
        results.push({
          integrationId: integration.id,
          storeId: integration.storeId,
          status: health.status,
          message: health.message,
        });
      }
    }

    return results;
  }
}

