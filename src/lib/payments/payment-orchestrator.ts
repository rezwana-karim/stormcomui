/**
 * Payment Orchestrator
 * Central service for routing payments to different gateways
 */

import { prisma } from '@/lib/prisma';
import { SSLCommerzService } from './providers/sslcommerz.service';
import { isEncryptedCredential, decryptJsonCredential } from '@/lib/encryption';
import type { PaymentConfiguration } from '@prisma/client';
import type {
  CreatePaymentParams,
  PaymentResult,
  RefundParams,
  RefundResult,
  PaymentGateway as _PaymentGateway,
} from './types';

interface SSLCommerzConfig {
  storeId: string;
  storePassword: string;
}

export class PaymentOrchestrator {
  /**
   * Create payment using configured gateway
   */
  static async createPayment(params: CreatePaymentParams): Promise<PaymentResult> {
    try {
      console.log('🔍 PaymentOrchestrator.createPayment called');
      console.log('🔍 Gateway:', params.gateway);
      console.log('🔍 Organization ID:', params.organizationId);
      console.log('🔍 Store ID:', params.storeId);
      console.log('🔍 Amount:', params.amount);
      
      // Get payment configuration for the store
      const config = await prisma.paymentConfiguration.findFirst({
        where: {
          organizationId: params.organizationId,
          gateway: params.gateway,
          isActive: true,
        },
      });

      console.log('🔍 Payment config found:', !!config);
      if (config) {
        console.log('🔍 Config gateway:', config.gateway);
        console.log('🔍 Config isActive:', config.isActive);
        console.log('🔍 Config isTestMode:', config.isTestMode);
      }

      if (!config) {
        console.error('❌ No payment configuration found');
        console.error('❌ Looking for: gateway=', params.gateway, 'organizationId=', params.organizationId);
        
        // Auto-create payment configuration if SSLCommerz credentials exist in environment
        if (params.gateway === 'SSLCOMMERZ' && process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD) {
          console.log('🔧 Auto-creating SSLCommerz payment configuration...');
          
          try {
            const newConfig = await prisma.paymentConfiguration.create({
              data: {
                organizationId: params.organizationId,
                gateway: 'SSLCOMMERZ',
                isActive: true,
                isTestMode: process.env.SSLCOMMERZ_IS_SANDBOX !== 'false',
                config: JSON.stringify({
                  storeId: process.env.SSLCOMMERZ_STORE_ID,
                  storePassword: process.env.SSLCOMMERZ_STORE_PASSWORD,
                }),
              },
            });
            
            console.log('✅ Auto-created payment configuration:', newConfig.id);
            
            // Use the newly created config
            return await this.processSSLCommerzPayment(params, newConfig);
          } catch (createError) {
            console.error('❌ Failed to auto-create payment configuration:', createError);
            return {
              success: false,
              paymentId: '',
              status: 'FAILED',
              error: {
                code: 'GATEWAY_NOT_CONFIGURED',
                message: `${params.gateway} is not configured for this store`,
              },
            };
          }
        }
        
        return {
          success: false,
          paymentId: '',
          status: 'FAILED',
          error: {
            code: 'GATEWAY_NOT_CONFIGURED',
            message: `${params.gateway} is not configured for this store`,
          },
        };
      }

      // Route to appropriate payment service
      switch (params.gateway) {
        case 'SSLCOMMERZ':
          return await this.processSSLCommerzPayment(params, config);

        case 'STRIPE':
          // TODO: Implement Stripe service
          throw new Error('Stripe not yet implemented');

        case 'BKASH':
          // TODO: Implement bKash service
          throw new Error('bKash not yet implemented');

        case 'NAGAD':
          // TODO: Implement Nagad service
          throw new Error('Nagad not yet implemented');

        case 'MANUAL':
          return await this.processManualPayment(params);

        default:
          return {
            success: false,
            paymentId: '',
            status: 'FAILED',
            error: {
              code: 'UNSUPPORTED_GATEWAY',
              message: `Gateway ${params.gateway} is not supported`,
            },
          };
      }
    } catch (error) {
      console.error('Payment orchestrator error:', error);
      
      return {
        success: false,
        paymentId: '',
        status: 'FAILED',
        error: {
          code: 'PAYMENT_ERROR',
          message: error instanceof Error ? error.message : 'Payment processing failed',
        },
      };
    }
  }

  /**
   * Process SSLCommerz payment
   */
  private static async processSSLCommerzPayment(
    params: CreatePaymentParams,
    config: PaymentConfiguration
  ): Promise<PaymentResult> {
    if (!config.config) {
      throw new Error('SSLCommerz configuration is missing');
    }

    let sslConfig: SSLCommerzConfig;
    if (typeof config.config === 'string') {
      sslConfig = isEncryptedCredential(config.config)
        ? decryptJsonCredential<SSLCommerzConfig>(config.config)
        : (JSON.parse(config.config) as SSLCommerzConfig);
    } else {
      sslConfig = config.config as unknown as SSLCommerzConfig;
    }

    const service = new SSLCommerzService({
      storeId: sslConfig.storeId,
      storePassword: sslConfig.storePassword,
      isSandbox: config.isTestMode,
    });

    return await service.createPayment(params);
  }

  /**
   * Process manual payment (Cash on Delivery, Bank Transfer)
   */
  private static async processManualPayment(
    params: CreatePaymentParams
  ): Promise<PaymentResult> {
    const paymentAttempt = await prisma.paymentAttempt.create({
      data: {
        orderId: params.orderId,
        gateway: 'MANUAL',
        method: params.method,
        // Store in smallest unit (cents/paisa) to satisfy Int column
        amount: Math.round(params.amount * 100),
        currency: params.currency,
        status: 'PENDING',
        metadata: JSON.stringify(params.metadata || {}),
      },
    });

    // Update order
    await prisma.order.update({
      where: { id: params.orderId },
      data: {
        paymentStatus: 'PENDING',
        status: 'PENDING',
      },
    });

    return {
      success: true,
      paymentId: paymentAttempt.id,
      status: 'PENDING',
      data: {
        message: 'Manual payment initiated. Please complete payment as instructed.',
      },
    };
  }

  /**
   * Refund payment
   */
  static async refundPayment(params: RefundParams): Promise<RefundResult> {
    try {
      // Find payment attempt
      const paymentAttempt = await prisma.paymentAttempt.findFirst({
        where: {
          orderId: params.orderId,
          status: 'SUCCEEDED',
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      if (!paymentAttempt) {
        return {
          success: false,
          status: 'FAILED',
          error: {
            code: 'PAYMENT_NOT_FOUND',
            message: 'No paid payment found for this order',
          },
        };
      }

      // Route to appropriate gateway
      switch (paymentAttempt.gateway) {
        case 'SSLCOMMERZ': {
          const service = await SSLCommerzService.createFromOrderId(params.orderId);
          return await service.refundPayment(params);
        }

        case 'STRIPE':
          // TODO: Implement Stripe refund
          throw new Error('Stripe refund not yet implemented');

        case 'BKASH':
        case 'NAGAD':
          // Mobile banking refunds typically require manual processing
          const existingMetadataStr = paymentAttempt.metadata || '{}';
          const existingMetadata = typeof existingMetadataStr === 'string' ? JSON.parse(existingMetadataStr) : {};
          
          await prisma.paymentAttempt.update({
            where: { id: paymentAttempt.id },
            data: {
              status: 'REFUNDED',
              metadata: JSON.stringify({
                ...existingMetadata,
                refundReason: params.reason,
                refundNote: 'Manual refund required',
              }),
            },
          });

          return {
            success: true,
            status: 'PENDING',
            refundId: `REF_${paymentAttempt.id}`,
          };

        default:
          return {
            success: false,
            status: 'FAILED',
            error: {
              code: 'UNSUPPORTED_GATEWAY',
              message: 'Refund not supported for this gateway',
            },
          };
      }
    } catch (error) {
      console.error('Refund error:', error);
      
      return {
        success: false,
        status: 'FAILED',
        error: {
          code: 'REFUND_ERROR',
          message: error instanceof Error ? error.message : 'Refund failed',
        },
      };
    }
  }

  /**
   * Calculate platform fee
   */
  static calculatePlatformFee(params: {
    amount: number;
    feePercent: number;
    feeFixed: number;
  }): {
    platformFee: number;
    vendorPayout: number;
    gatewayFee: number;
  } {
    const percentFee = Math.round(params.amount * params.feePercent);
    const platformFee = percentFee + params.feeFixed;
    const vendorPayout = params.amount - platformFee;

    return {
      platformFee,
      vendorPayout,
      gatewayFee: 0, // Gateway fees are typically deducted by the gateway itself
    };
  }

  /**
   * Get payment status
   */
  static async getPaymentStatus(orderId: string): Promise<Record<string, unknown> | null> {
    const paymentAttempt = await prisma.paymentAttempt.findFirst({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });

    if (!paymentAttempt) {
      return null;
    }

    return {
      paymentId: paymentAttempt.id,
      orderId: paymentAttempt.orderId,
      gateway: paymentAttempt.gateway,
      method: paymentAttempt.method,
      amount: paymentAttempt.amount,
      currency: paymentAttempt.currency,
      status: paymentAttempt.status,
      paidAt: paymentAttempt.paidAt,
      errorMessage: paymentAttempt.errorMessage,
      metadata: paymentAttempt.metadata,
    };
  }
}
