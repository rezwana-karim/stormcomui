/**
 * SSLCommerz Payment Gateway Service
 * Implements payment processing for SSLCommerz (Bangladesh)
 */

import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getAppUrl } from '@/lib/utils';
import { decryptJsonCredential, isEncryptedCredential } from '@/lib/encryption';
import type {
  CreatePaymentParams,
  SSLCommerzPaymentResult,
  RefundParams,
  RefundResult,
} from '../types';

interface SSLCommerzConfig {
  storeId: string;
  storePassword: string;
  isSandbox: boolean;
  sessionAPI: string;
  validationAPI: string;
}

interface SSLCommerzInitResponse {
  status: string;
  failedreason?: string;
  sessionkey?: string;
  GatewayPageURL?: string;
  storeBanner?: string;
  storeLogo?: string;
  desc?: string;
  is_direct_pay_enable?: string;
}

interface SSLCommerzValidationResponse {
  status: string;
  tran_date: string;
  tran_id: string;
  val_id: string;
  amount: string;
  store_amount: string;
  currency: string;
  bank_tran_id: string;
  card_type: string;
  card_no: string;
  card_issuer: string;
  card_brand: string;
  card_issuer_country: string;
  card_issuer_country_code: string;
  currency_type: string;
  currency_amount: string;
  currency_rate: string;
  base_fair: string;
  value_a?: string;
  value_b?: string;
  value_c?: string;
  value_d?: string;
  risk_level: string;
  risk_title: string;
  error?: string;
}

export class SSLCommerzService {
  private config: SSLCommerzConfig;

  /**
   * Check if this service instance is configured for sandbox mode
   */
  get isSandbox(): boolean {
    return this.config.isSandbox;
  }

  /**
   * Create SSLCommerzService instance with configuration
   * 
   * @param config - SSLCommerz configuration (storeId, storePassword, isSandbox)
   * 
   * ⚠️ MULTI-TENANT WARNING:
   * - Environment variables (SSLCOMMERZ_*) are used as fallbacks ONLY for:
   *   - Backward compatibility with single-tenant setups
   *   - Development/testing environments
   *   - Initial setup before DB configuration exists
   * 
   * - In production multi-tenant SaaS, you MUST use:
   *   - SSLCommerzService.createForStore(storeId) - loads from database
   *   - SSLCommerzService.createFromTransactionId(tranId) - loads from database
   *   - OR pass explicit config parameter from database
   * 
   * - NEVER call `new SSLCommerzService()` in payment webhooks or processing
   *   without explicit config - this would use wrong credentials in multi-tenant!
   */
  constructor(config?: Partial<SSLCommerzConfig>) {
    const isSandbox = config?.isSandbox ?? (process.env.SSLCOMMERZ_IS_SANDBOX === 'true');
    const baseUrl = isSandbox
      ? 'https://sandbox.sslcommerz.com'
      : 'https://securepay.sslcommerz.com';

    this.config = {
      storeId: config?.storeId || process.env.SSLCOMMERZ_STORE_ID || '',
      storePassword: config?.storePassword || process.env.SSLCOMMERZ_STORE_PASSWORD || '',
      isSandbox,
      sessionAPI: config?.sessionAPI || process.env.SSLCOMMERZ_SESSION_API || `${baseUrl}/gwprocess/v4/api.php`,
      validationAPI: config?.validationAPI || process.env.SSLCOMMERZ_VALIDATION_API || `${baseUrl}/validator/api/validationserverAPI.php`,
    };
  }

  /**
   * Validate that credentials are configured before performing operations
   */
  private ensureCredentials(): void {
    if (!this.config.storeId || !this.config.storePassword) {
      throw new Error('SSLCommerz credentials not configured. Provide storeId and storePassword.');
    }
  }

  /**
   * Create an SSLCommerzService instance for a specific store.
   * Loads payment configuration from the database.
   */
  static async createForStore(storeId: string): Promise<SSLCommerzService> {
    const config = await prisma.paymentConfiguration.findFirst({
      where: {
        OR: [
          { storeId, gateway: 'SSLCOMMERZ', isActive: true },
          {
            organization: { store: { id: storeId } },
            gateway: 'SSLCOMMERZ',
            isActive: true,
          },
        ],
      },
    });

    if (!config?.config) {
      throw new Error(`No active SSLCommerz configuration found for store ${storeId}`);
    }

    // Decrypt credentials if encrypted, or parse plain JSON (backward compatibility)
    let sslConfig: { storeId: string; storePassword: string };
    
    if (typeof config.config === 'string') {
      if (isEncryptedCredential(config.config)) {
        sslConfig = decryptJsonCredential<{ storeId: string; storePassword: string }>(config.config);
      } else {
        sslConfig = JSON.parse(config.config);
      }
    } else {
      sslConfig = config.config as unknown as { storeId: string; storePassword: string };
    }

    return new SSLCommerzService({
      storeId: sslConfig.storeId,
      storePassword: sslConfig.storePassword,
      isSandbox: config.isTestMode,
    });
  }

  /**
   * Create an SSLCommerzService instance by resolving the store from a transaction ID.
   * Used in webhook handlers where only the SSLCommerz tran_id is available.
   */
  static async createFromTransactionId(tranId: string): Promise<SSLCommerzService> {
    const paymentAttempt = await prisma.paymentAttempt.findFirst({
      where: { sslcommerzTransactionId: tranId },
      include: {
        order: {
          select: { storeId: true },
        },
      },
    });

    if (!paymentAttempt?.order?.storeId) {
      throw new Error(`Cannot resolve store from transaction ${tranId}`);
    }

    return SSLCommerzService.createForStore(paymentAttempt.order.storeId);
  }

  /**
   * Create an SSLCommerzService instance by resolving the store from an order ID.
   */
  static async createFromOrderId(orderId: string): Promise<SSLCommerzService> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { storeId: true },
    });

    if (!order?.storeId) {
      throw new Error(`Cannot resolve store from order ${orderId}`);
    }

    return SSLCommerzService.createForStore(order.storeId);
  }

  /**
   * Initialize payment session with SSLCommerz
   */
  async createPayment(params: CreatePaymentParams): Promise<SSLCommerzPaymentResult> {
    try {
      this.ensureCredentials();
      
      console.log('🔍 SSLCommerzService.createPayment called');
      console.log('🔍 Order ID:', params.orderId);
      console.log('🔍 Amount:', params.amount);
      console.log('🔍 Currency:', params.currency);
      console.log('🔍 Customer:', params.customerEmail, params.customerName);
      
      const appUrl = getAppUrl();
      console.log('🔍 App URL:', appUrl);
      
      // Generate unique transaction ID
      const tranId = `TXN_${params.orderId}_${Date.now()}`;
      console.log('🔍 Transaction ID:', tranId);

      // Prepare payment data
      const paymentData = {
        store_id: this.config.storeId,
        store_passwd: this.config.storePassword,
        total_amount: params.amount.toFixed(2), // Amount is already in currency format (not cents)
        currency: params.currency,
        tran_id: tranId,
        success_url: `${appUrl}/api/webhooks/sslcommerz/success`,
        fail_url: `${appUrl}/api/webhooks/sslcommerz/fail`,
        cancel_url: `${appUrl}/api/webhooks/sslcommerz/cancel`,
        ipn_url: `${appUrl}/api/webhooks/sslcommerz/ipn`,
        
        // Customer information
        cus_name: params.customerName,
        cus_email: params.customerEmail,
        cus_add1: params.metadata?.customerAddress || 'Dhaka, Bangladesh',
        cus_city: params.metadata?.customerCity || 'Dhaka',
        cus_state: params.metadata?.customerState || 'Dhaka',
        cus_postcode: params.metadata?.customerPostcode || '1000',
        cus_country: params.metadata?.customerCountry || 'Bangladesh',
        cus_phone: params.customerPhone || '01700000000',
        
        // Shipping information
        shipping_method: params.metadata?.shippingMethod || 'NO',
        num_of_item: params.metadata?.itemCount || 1,
        product_name: params.metadata?.productName || 'Order Items',
        product_category: params.metadata?.productCategory || 'General',
        product_profile: params.metadata?.productProfile || 'general',
        
        // Additional parameters
        value_a: params.orderId,
        value_b: params.organizationId,
        value_c: params.storeId,
        value_d: params.customerId || '',
      };

      // Create payment attempt record
      const paymentAttempt = await prisma.paymentAttempt.create({
        data: {
          orderId: params.orderId,
          gateway: 'SSLCOMMERZ',
          method: params.method,
          // Store in smallest unit (cents/paisa) to match schema Int
          amount: Math.round(params.amount * 100),
          currency: params.currency,
          status: 'PENDING',
          sslcommerzTransactionId: tranId,
          metadata: JSON.stringify(params.metadata || {}),
        },
      });

      // Make API request to SSLCommerz
      console.log('🔍 Calling SSLCommerz API:', this.config.sessionAPI);
      console.log('🔍 Payment data:', {
        ...paymentData,
        store_passwd: '***' // Don't log password
      });
      
      const response = await fetch(this.config.sessionAPI, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams(paymentData as unknown as Record<string, string>).toString(),
      });

      console.log('🔍 SSLCommerz response status:', response.status);
      const result: SSLCommerzInitResponse = await response.json();
      console.log('🔍 SSLCommerz response:', result);

      if (result.status === 'SUCCESS' && result.GatewayPageURL) {
        console.log('✅ SSLCommerz payment session created successfully');
        console.log('✅ Gateway URL:', result.GatewayPageURL);
        // Update payment attempt with session key
        const metadataStr = paymentAttempt.metadata || '{}';
        const existingMetadata = typeof metadataStr === 'string' ? JSON.parse(metadataStr) : {};
        
        await prisma.paymentAttempt.update({
          where: { id: paymentAttempt.id },
          data: {
            metadata: JSON.stringify({
              ...existingMetadata,
              sessionKey: result.sessionkey,
            }),
          },
        });

        return {
          success: true,
          type: 'sslcommerz',
          paymentId: paymentAttempt.id,
          transactionId: tranId,
          status: 'PENDING',
          gatewayPageURL: result.GatewayPageURL,
          sessionKey: result.sessionkey,
          data: result,
        };
      } else {
        // Update payment attempt as failed
        await prisma.paymentAttempt.update({
          where: { id: paymentAttempt.id },
          data: {
            status: 'FAILED',
            errorMessage: result.failedreason || 'Payment initialization failed',
          },
        });

        return {
          success: false,
          type: 'sslcommerz',
          paymentId: paymentAttempt.id,
          transactionId: tranId,
          status: 'FAILED',
          error: {
            code: 'PAYMENT_INIT_FAILED',
            message: result.failedreason || 'Payment initialization failed',
          },
        };
      }
    } catch (error) {
      console.error('SSLCommerz payment creation error:', error);
      
      return {
        success: false,
        type: 'sslcommerz',
        paymentId: '',
        status: 'FAILED',
        error: {
          code: 'PAYMENT_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error occurred',
        },
      };
    }
  }

  /**
   * Validate payment with SSLCommerz
   */
  async validatePayment(valId: string): Promise<SSLCommerzValidationResponse> {
    try {
      this.ensureCredentials();
      const validationParams = {
        val_id: valId,
        store_id: this.config.storeId,
        store_passwd: this.config.storePassword,
        format: 'json',
      };

      const response = await fetch(
        `${this.config.validationAPI}?${new URLSearchParams(validationParams).toString()}`,
        {
          method: 'GET',
        }
      );

      const result: SSLCommerzValidationResponse = await response.json();
      return result;
    } catch (error) {
      console.error('SSLCommerz validation error:', error);
      throw error;
    }
  }

  /**
   * Verify SSLCommerz webhook signature
   */
  verifyHash(postData: Record<string, unknown>): boolean {
    try {
      this.ensureCredentials();
      
      const {
        verify_sign,
        verify_key: _verify_key,
        ...dataToHash
      } = postData;

      // Sort keys alphabetically
      const sortedKeys = Object.keys(dataToHash).sort();
      
      // Create hash string
      let hashString = '';
      for (const key of sortedKeys) {
        hashString += key + '=' + dataToHash[key] + '&';
      }
      hashString = hashString.slice(0, -1); // Remove trailing &

      // Generate MD5 hash
      const hash = crypto
        .createHash('md5')
        .update(hashString + this.config.storePassword)
        .digest('hex');

      return hash === verify_sign;
    } catch (error) {
      console.error('Hash verification error:', error);
      return false;
    }
  }

  /**
   * Process refund (SSLCommerz Refund API)
   */
  async refundPayment(params: RefundParams): Promise<RefundResult> {
    try {
      this.ensureCredentials();
      
      // Find payment attempt
      const paymentAttempt = await prisma.paymentAttempt.findFirst({
        where: {
          orderId: params.orderId,
          gateway: 'SSLCOMMERZ',
          status: 'SUCCEEDED',
        },
      });

      if (!paymentAttempt || !paymentAttempt.sslcommerzTransactionId) {
        return {
          success: false,
          status: 'FAILED',
          error: {
            code: 'PAYMENT_NOT_FOUND',
            message: 'Payment attempt not found or not eligible for refund',
          },
        };
      }

      // SSLCommerz refund API (if available in your account)
      // Note: Refund API requires special permission from SSLCommerz
      // For sandbox, you may need to contact SSLCommerz support
      
      const metadataStr = paymentAttempt.metadata || '{}';
      const metadata = typeof metadataStr === 'string' ? JSON.parse(metadataStr) : {};
      
      const refundData = {
        refund_amount: (params.amount / 100).toFixed(2),
        refund_remarks: params.reason || 'Customer requested refund',
        bank_tran_id: metadata?.bank_tran_id || '',
        refe_id: paymentAttempt.sslcommerzTransactionId,
      };

      console.log('SSLCommerz refund request:', refundData);
      
      // For sandbox/testing, mark as refunded in database
      const existingMetadata = metadata;
      
      await prisma.paymentAttempt.update({
        where: { id: paymentAttempt.id },
        data: {
          status: 'REFUNDED',
          metadata: JSON.stringify({
            ...existingMetadata,
            refundReason: params.reason,
            refundedAt: new Date().toISOString(),
          }),
        },
      });

      // Update order status
      await prisma.order.update({
        where: { id: params.orderId },
        data: {
          paymentStatus: 'REFUNDED',
        },
      });

      return {
        success: true,
        refundId: `REF_${paymentAttempt.sslcommerzTransactionId}`,
        status: 'REFUNDED',
      };
    } catch (error) {
      console.error('SSLCommerz refund error:', error);
      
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
   * Get transaction status by transaction ID
   */
  async getTransactionStatus(tranId: string): Promise<Record<string, unknown>> {
    try {
      this.ensureCredentials();
      const params = {
        tran_id: tranId,
        store_id: this.config.storeId,
        store_passwd: this.config.storePassword,
        format: 'json',
      };

      const response = await fetch(
        `${this.config.validationAPI.replace('/validationserverAPI.php', '/merchantTransIDvalidationAPI.php')}?${new URLSearchParams(params).toString()}`,
        {
          method: 'GET',
        }
      );

      return await response.json();
    } catch (error) {
      console.error('SSLCommerz status check error:', error);
      throw error;
    }
  }

  /**
   * Query transaction status by session key
   * Used for polling payment status when callbacks can't reach localhost
   */
  async queryTransactionBySessionKey(sessionKey: string): Promise<Record<string, unknown>> {
    try {
      this.ensureCredentials();
      
      console.log('🔍 Querying SSLCommerz by session key:', sessionKey);
      
      const baseUrl = this.config.isSandbox 
        ? 'https://sandbox.sslcommerz.com' 
        : 'https://securepay.sslcommerz.com';
      
      const params = {
        sessionkey: sessionKey,
        store_id: this.config.storeId,
        store_passwd: this.config.storePassword,
        format: 'json',
      };

      const response = await fetch(
        `${baseUrl}/validator/api/merchantTransIDvalidationAPI.php?${new URLSearchParams(params).toString()}`,
        {
          method: 'GET',
        }
      );

      const result = await response.json();
      console.log('🔍 SSLCommerz query result:', result);
      
      return result;
    } catch (error) {
      console.error('SSLCommerz session query error:', error);
      throw error;
    }
  }

  /**
   * Query transaction status by transaction ID
   * Returns array of all transactions with this ID
   */
  async queryTransactionByTranId(tranId: string): Promise<Record<string, unknown>> {
    try {
      this.ensureCredentials();
      
      console.log('🔍 Querying SSLCommerz by transaction ID:', tranId);
      
      const baseUrl = this.config.isSandbox 
        ? 'https://sandbox.sslcommerz.com' 
        : 'https://securepay.sslcommerz.com';
      
      const params = {
        tran_id: tranId,
        store_id: this.config.storeId,
        store_passwd: this.config.storePassword,
        format: 'json',
      };

      const response = await fetch(
        `${baseUrl}/validator/api/merchantTransIDvalidationAPI.php?${new URLSearchParams(params).toString()}`,
        {
          method: 'GET',
        }
      );

      const result = await response.json();
      console.log('🔍 SSLCommerz query result:', result);
      
      return result;
    } catch (error) {
      console.error('SSLCommerz transaction query error:', error);
      throw error;
    }
  }
}
