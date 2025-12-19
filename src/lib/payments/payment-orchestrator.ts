/**
 * Payment Orchestrator
 * Central service for routing payments to different gateways
 */

import { prisma } from '@/lib/prisma';
import { sslcommerzService } from './providers/sslcommerz.service';
import type {
  CreatePaymentParams,
  PaymentResult,
  RefundParams,
  RefundResult,
  PaymentGateway,
} from './types';

export class PaymentOrchestrator {
  /**
   * Create payment using configured gateway
   */
  static async createPayment(params: CreatePaymentParams): Promise<PaymentResult> {
    try {
      // Get payment configuration for the store
      const config = await prisma.paymentConfiguration.findFirst({
        where: {
          organizationId: params.organizationId,
          gateway: params.gateway,
          isActive: true,
        },
      });

      if (!config) {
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
    config: any
  ): Promise<PaymentResult> {
    const service = new (await import('./providers/sslcommerz.service')).SSLCommerzService({
      storeId: config.config.storeId,
      storePassword: config.config.storePassword,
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
        amount: params.amount,
        currency: params.currency,
        status: 'PENDING',
        metadata: params.metadata || {},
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
        case 'SSLCOMMERZ':
          return await sslcommerzService.refundPayment(params);

        case 'STRIPE':
          // TODO: Implement Stripe refund
          throw new Error('Stripe refund not yet implemented');

        case 'BKASH':
        case 'NAGAD':
          // Mobile banking refunds typically require manual processing
          const existingMetadata = (paymentAttempt.metadata as Record<string, any>) || {};
          
          await prisma.paymentAttempt.update({
            where: { id: paymentAttempt.id },
            data: {
              status: 'REFUNDED',
              metadata: {
                ...existingMetadata,
                refundReason: params.reason,
                refundNote: 'Manual refund required',
              } as any,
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
  static async getPaymentStatus(orderId: string): Promise<any> {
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
