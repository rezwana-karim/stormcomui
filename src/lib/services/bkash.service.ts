/**
 * bKash Payment Gateway Service
 * 
 * Implements bKash Tokenized Checkout API for Bangladesh mobile wallet payments
 * 
 * Features:
 * - OAuth 2.0 authentication with token caching
 * - Payment creation, execution, and status querying
 * - Refund processing (full and partial)
 * - Comprehensive error handling
 * 
 * API Documentation: https://developer.bka.sh/docs/tokenized-checkout-overview
 */

import axios, { AxiosError } from 'axios';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface BkashConfig {
  baseUrl: string;
  appKey: string;
  appSecret: string;
  username: string;
  password: string;
}

interface GrantTokenResponse {
  id_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
}

interface CreatePaymentRequest {
  amount: string; // "100.50" format
  currency: 'BDT';
  intent: 'sale';
  merchantInvoiceNumber: string;
  callbackURL: string;
}

interface CreatePaymentResponse {
  paymentID: string;
  bkashURL: string;
  callbackURL: string;
  successCallbackURL: string;
  failureCallbackURL: string;
  cancelledCallbackURL: string;
  amount: string;
  intent: string;
  currency: string;
  merchantInvoiceNumber: string;
  paymentCreateTime: string;
  transactionStatus: string;
  statusCode: string;
  statusMessage: string;
}

interface ExecutePaymentResponse {
  paymentID: string;
  trxID: string; // bKash transaction ID
  transactionStatus: 'Completed' | 'Failed';
  amount: string;
  currency: string;
  intent: string;
  paymentExecuteTime: string;
  merchantInvoiceNumber: string;
  customerMsisdn: string; // Customer phone number
  statusCode: string;
  statusMessage: string;
}

interface QueryPaymentResponse {
  paymentID: string;
  trxID?: string;
  transactionStatus: string;
  amount: string;
  currency: string;
  intent: string;
  merchantInvoiceNumber: string;
  customerMsisdn?: string;
  statusCode: string;
  statusMessage: string;
}

interface RefundPaymentRequest {
  trxID: string;
  amount: number;
  reason: string;
  sku?: string;
}

interface RefundPaymentResponse {
  originalTrxID: string;
  refundTrxID: string;
  transactionStatus: string;
  amount: string;
  currency: string;
  statusCode: string;
  statusMessage: string;
}

// ============================================================================
// SERVICE CLASS
// ============================================================================

export class BkashService {
  private config: BkashConfig;
  private tokenCache: {
    id_token: string;
    expires_at: Date;
    refresh_token: string;
  } | null = null;

  constructor() {
    const isSandbox = process.env.BKASH_MODE !== 'production';
    
    this.config = {
      baseUrl: isSandbox 
        ? 'https://tokenized.sandbox.bka.sh/v1.2.0-beta'
        : 'https://tokenized.pay.bka.sh/v1.2.0-beta',
      appKey: process.env.BKASH_APP_KEY || '',
      appSecret: process.env.BKASH_APP_SECRET || '',
      username: process.env.BKASH_USERNAME || '',
      password: process.env.BKASH_PASSWORD || '',
    };

    if (!this.config.appKey || !this.config.appSecret) {
      console.warn('bKash credentials not configured. Service will not be functional.');
    }
  }

  /**
   * Step 1: Grant Token (OAuth 2.0)
   * Obtains access token for API authentication
   * Token expires after 1 hour, refreshed 5 minutes before expiry
   */
  async grantToken(): Promise<string> {
    // Check cache (refresh 5 minutes before expiry)
    if (this.tokenCache && this.tokenCache.expires_at > new Date(Date.now() + 5 * 60 * 1000)) {
      return this.tokenCache.id_token;
    }

    try {
      const response = await axios.post<GrantTokenResponse>(
        `${this.config.baseUrl}/tokenized/checkout/token/grant`,
        {
          app_key: this.config.appKey,
          app_secret: this.config.appSecret,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            username: this.config.username,
            password: this.config.password,
          },
        }
      );

      this.tokenCache = {
        id_token: response.data.id_token,
        expires_at: new Date(Date.now() + (response.data.expires_in - 300) * 1000), // Refresh 5 min early
        refresh_token: response.data.refresh_token,
      };

      return response.data.id_token;
    } catch (error: unknown) {
      if (error instanceof AxiosError) {
        console.error('bKash grant token error:', error.response?.data);
        throw new Error(`Failed to obtain bKash access token: ${error.response?.data?.statusMessage || error.message}`);
      }
      throw new Error('Failed to obtain bKash access token');
    }
  }

  /**
   * Step 2: Create Payment
   * Initializes payment and returns bKash payment URL
   */
  async createPayment(params: {
    orderId: string;
    amount: number; // In BDT (e.g., 150.50)
    storeId: string;
    callbackUrl: string;
  }): Promise<CreatePaymentResponse> {
    const token = await this.grantToken();

    const payload: CreatePaymentRequest = {
      amount: params.amount.toFixed(2),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: params.orderId,
      callbackURL: params.callbackUrl,
    };

    try {
      const response = await axios.post<CreatePaymentResponse>(
        `${this.config.baseUrl}/tokenized/checkout/create`,
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': token,
            'X-APP-Key': this.config.appKey,
          },
        }
      );

      // Note: PaymentAttempt tracking would be handled by the calling API route
      // to maintain proper transaction context

      return response.data;
    } catch (error: unknown) {
      if (error instanceof AxiosError) {
        console.error('bKash create payment error:', error.response?.data);
        throw new Error(error.response?.data?.statusMessage || 'Failed to create bKash payment');
      }
      throw new Error('Failed to create bKash payment');
    }
  }

  /**
   * Step 3: Execute Payment
   * Completes payment after customer approval in bKash app
   */
  async executePayment(paymentID: string): Promise<ExecutePaymentResponse> {
    const token = await this.grantToken();

    try {
      const response = await axios.post<ExecutePaymentResponse>(
        `${this.config.baseUrl}/tokenized/checkout/execute`,
        { paymentID },
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': token,
            'X-APP-Key': this.config.appKey,
          },
        }
      );

      return response.data;
    } catch (error: unknown) {
      if (error instanceof AxiosError) {
        console.error('bKash execute payment error:', error.response?.data);
        throw new Error(error.response?.data?.statusMessage || 'Failed to execute bKash payment');
      }
      throw new Error('Failed to execute bKash payment');
    }
  }

  /**
   * Step 4: Query Payment Status
   * Polls payment status during customer approval flow
   */
  async queryPayment(paymentID: string): Promise<QueryPaymentResponse> {
    const token = await this.grantToken();

    try {
      const response = await axios.post<QueryPaymentResponse>(
        `${this.config.baseUrl}/tokenized/checkout/payment/status`,
        { paymentID },
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': token,
            'X-APP-Key': this.config.appKey,
          },
        }
      );

      return response.data;
    } catch (error: unknown) {
      if (error instanceof AxiosError) {
        console.error('bKash query payment error:', error.response?.data);
        throw new Error('Failed to query bKash payment status');
      }
      throw new Error('Failed to query bKash payment status');
    }
  }

  /**
   * Step 5: Refund Payment
   * Issues full or partial refund (processes in 3-5 business days)
   */
  async refundPayment(params: RefundPaymentRequest): Promise<RefundPaymentResponse> {
    const token = await this.grantToken();

    try {
      const response = await axios.post<RefundPaymentResponse>(
        `${this.config.baseUrl}/tokenized/checkout/payment/refund`,
        {
          paymentID: params.trxID,
          amount: params.amount.toFixed(2),
          trxID: params.trxID,
          sku: params.sku || 'N/A',
          reason: params.reason,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': token,
            'X-APP-Key': this.config.appKey,
          },
        }
      );

      return response.data;
    } catch (error: unknown) {
      if (error instanceof AxiosError) {
        console.error('bKash refund error:', error.response?.data);
        throw new Error(error.response?.data?.statusMessage || 'Failed to process bKash refund');
      }
      throw new Error('Failed to process bKash refund');
    }
  }

  /**
   * Helper: Check if bKash is configured
   */
  isConfigured(): boolean {
    return !!(this.config.appKey && this.config.appSecret && this.config.username && this.config.password);
  }

  /**
   * Helper: Get mode (sandbox/production)
   */
  getMode(): 'sandbox' | 'production' {
    return process.env.BKASH_MODE === 'production' ? 'production' : 'sandbox';
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

let bkashServiceInstance: BkashService | null = null;

export function getBkashService(): BkashService {
  if (!bkashServiceInstance) {
    bkashServiceInstance = new BkashService();
  }
  return bkashServiceInstance;
}
