/**
 * Payment Gateway Abstraction (Strategy Pattern)
 *
 * Provides a gateway-agnostic interface for payment processing.
 * SSLCommerz is the primary production gateway for Bangladesh market.
 */

import crypto from 'crypto';

/**
 * Ensures app URL has proper protocol (https:// in production, http:// in dev)
 * Prevents SSLCommerz from treating callback URLs as relative paths
 */
function getAppUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  
  // Default to localhost in development
  if (!envUrl) {
    return 'http://localhost:3000';
  }
  
  // If URL already has protocol, return as-is
  if (envUrl.startsWith('http://') || envUrl.startsWith('https://')) {
    return envUrl;
  }
  
  // Add https:// for production domains, http:// for localhost
  const protocol = envUrl.includes('localhost') ? 'http://' : 'https://';
  return `${protocol}${envUrl}`;
}

export interface CreatePaymentIntent {
  amount: number;
  currency: string;
  description: string;
  metadata: Record<string, string>;
  returnUrl?: string;
  cancelUrl?: string;
  failUrl?: string;
  ipnUrl?: string;
  customerId?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
}

export interface PaymentResult {
  success: boolean;
  transactionId: string;
  checkoutUrl?: string;
  status: 'pending' | 'success' | 'failed';
  rawResponse?: Record<string, unknown>;
  error?: string;
}

export interface RefundRequest {
  transactionId: string;
  amount: number;
  reason?: string;
}

export interface WebhookVerification {
  isValid: boolean;
  event?: string;
  data?: Record<string, unknown>;
}

export interface PaymentGateway {
  name: string;
  createPayment(intent: CreatePaymentIntent): Promise<PaymentResult>;
  verifyWebhook(payload: string, signature: string): Promise<WebhookVerification>;
  refund(request: RefundRequest): Promise<PaymentResult>;
  getPaymentStatus(transactionId: string): Promise<PaymentResult>;
}

interface SSLCommerzInitResponse {
  status: string;
  failedreason?: string;
  sessionkey?: string;
  GatewayPageURL?: string;
  desc?: string;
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
  error?: string;
}

/**
 * Production SSLCommerz gateway for subscription payments.
 * Calls the real SSLCommerz session API to create payment sessions
 * and validates payments via the validation API.
 */
class SSLCommerzGateway implements PaymentGateway {
  name = 'sslcommerz';
  private storeId: string;
  private storePassword: string;
  private isSandbox: boolean;
  private baseUrl: string;
  private sessionAPI: string;
  private validationAPI: string;

  constructor() {
    this.storeId = process.env.SSLCOMMERZ_STORE_ID ?? '';
    this.storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD ?? '';
    this.isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX === 'true';
    this.baseUrl = this.isSandbox
      ? 'https://sandbox.sslcommerz.com'
      : 'https://securepay.sslcommerz.com';
    this.sessionAPI = process.env.SSLCOMMERZ_SESSION_API ?? `${this.baseUrl}/gwprocess/v4/api.php`;
    this.validationAPI = process.env.SSLCOMMERZ_VALIDATION_API ?? `${this.baseUrl}/validator/api/validationserverAPI.php`;
  }

  private ensureCredentials(): void {
    if (!this.storeId || !this.storePassword) {
      throw new Error('SSLCommerz credentials not configured. Set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD.');
    }
  }

  async createPayment(intent: CreatePaymentIntent): Promise<PaymentResult> {
    this.ensureCredentials();

    const tranId = `SUB_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    const appUrl = getAppUrl();

    const paymentData: Record<string, string> = {
      store_id: this.storeId,
      store_passwd: this.storePassword,
      total_amount: intent.amount.toFixed(2),
      currency: intent.currency || 'BDT',
      tran_id: tranId,
      success_url: intent.returnUrl || `${appUrl}/api/subscriptions/sslcommerz/success`,
      fail_url: intent.failUrl || `${appUrl}/api/subscriptions/sslcommerz/fail`,
      cancel_url: intent.cancelUrl || `${appUrl}/api/subscriptions/sslcommerz/cancel`,
      ipn_url: intent.ipnUrl || `${appUrl}/api/subscriptions/sslcommerz/ipn`,
      cus_name: intent.customerName || 'Subscriber',
      cus_email: intent.customerEmail || 'subscriber@example.com',
      cus_add1: 'Bangladesh',
      cus_city: 'Dhaka',
      cus_state: 'Dhaka',
      cus_postcode: '1000',
      cus_country: 'Bangladesh',
      cus_phone: intent.customerPhone || '01700000000',
      shipping_method: 'NO',
      num_of_item: '1',
      product_name: intent.description,
      product_category: 'Subscription',
      product_profile: 'non-physical-goods',
      // Encode subscription metadata in custom fields for webhook processing
      value_a: intent.metadata.storeId || '',
      value_b: intent.metadata.planId || '',
      value_c: intent.metadata.subscriptionId || '',
      value_d: intent.metadata.billingCycle || '',
    };

    try {
      const response = await fetch(this.sessionAPI, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(paymentData).toString(),
      });

      const result: SSLCommerzInitResponse = await response.json();

      if (result.status === 'SUCCESS' && result.GatewayPageURL) {
        return {
          success: true,
          transactionId: tranId,
          checkoutUrl: result.GatewayPageURL,
          status: 'pending',
          rawResponse: {
            sessionKey: result.sessionkey,
            gatewayPageURL: result.GatewayPageURL,
            ...intent.metadata,
          },
        };
      }

      return {
        success: false,
        transactionId: tranId,
        status: 'failed',
        error: result.failedreason || 'SSLCommerz session creation failed',
        rawResponse: result as unknown as Record<string, unknown>,
      };
    } catch (error) {
      return {
        success: false,
        transactionId: tranId,
        status: 'failed',
        error: error instanceof Error ? error.message : 'SSLCommerz API request failed',
      };
    }
  }

  /**
   * Verify SSLCommerz webhook via MD5 hash comparison.
   * In sandbox mode, hash verification is lenient.
   */
  async verifyWebhook(payload: string, _signature: string): Promise<WebhookVerification> {
    try {
      const data = JSON.parse(payload) as Record<string, unknown>;

      if (!this.isSandbox && this.storePassword) {
        const isValid = this.verifyHash(data);
        if (!isValid) {
          return { isValid: false };
        }
      }

      return { isValid: true, event: 'payment', data };
    } catch {
      return { isValid: false };
    }
  }

  private verifyHash(data: Record<string, unknown>): boolean {
    const { verify_sign, verify_key: _vk, ...rest } = data;
    const sorted = Object.keys(rest).sort();
    let hashStr = '';
    for (const key of sorted) {
      hashStr += `${key}=${rest[key]}&`;
    }
    hashStr = hashStr.slice(0, -1);
    const hash = crypto.createHash('md5').update(hashStr + this.storePassword).digest('hex');
    return hash === verify_sign;
  }

  /**
   * Validate a payment with SSLCommerz validation API using val_id.
   */
  async validatePayment(valId: string): Promise<SSLCommerzValidationResponse> {
    this.ensureCredentials();

    const params = new URLSearchParams({
      val_id: valId,
      store_id: this.storeId,
      store_passwd: this.storePassword,
      format: 'json',
    });

    const response = await fetch(`${this.validationAPI}?${params.toString()}`);
    return response.json() as Promise<SSLCommerzValidationResponse>;
  }

  async refund(request: RefundRequest): Promise<PaymentResult> {
    this.ensureCredentials();

    try {
      const refundUrl = `${this.baseUrl}/validator/api/merchantTransIDvalidationAPI.php`;
      const params = new URLSearchParams({
        tran_id: request.transactionId,
        store_id: this.storeId,
        store_passwd: this.storePassword,
        format: 'json',
      });

      const response = await fetch(`${refundUrl}?${params.toString()}`);
      const result = await response.json();

      return {
        success: result.status === 'VALID' || result.status === 'VALIDATED',
        transactionId: `ssl_ref_${Date.now()}`,
        status: result.status === 'VALID' ? 'success' : 'failed',
        rawResponse: result as Record<string, unknown>,
      };
    } catch (error) {
      return {
        success: false,
        transactionId: request.transactionId,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Refund failed',
      };
    }
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentResult> {
    this.ensureCredentials();

    try {
      const statusUrl = `${this.baseUrl}/validator/api/merchantTransIDvalidationAPI.php`;
      const params = new URLSearchParams({
        tran_id: transactionId,
        store_id: this.storeId,
        store_passwd: this.storePassword,
        format: 'json',
      });

      const response = await fetch(`${statusUrl}?${params.toString()}`);
      const result = await response.json();

      const status = result.status === 'VALID' || result.status === 'VALIDATED'
        ? 'success' as const
        : result.status === 'FAILED'
          ? 'failed' as const
          : 'pending' as const;

      return {
        success: status === 'success',
        transactionId,
        status,
        rawResponse: result as Record<string, unknown>,
      };
    } catch {
      return { success: false, transactionId, status: 'failed', error: 'Status check failed' };
    }
  }
}

// Manual / Cash payment (for testing or offline)
export class ManualGateway implements PaymentGateway {
  name = 'manual';

  async createPayment(intent: CreatePaymentIntent): Promise<PaymentResult> {
    return {
      success: true,
      transactionId: `manual_${Date.now()}`,
      status: 'success',
      rawResponse: { ...intent, note: 'Manual payment - approved instantly' },
    };
  }

  async verifyWebhook(_payload: string, _signature: string): Promise<WebhookVerification> {
    return { isValid: true, event: 'manual_confirmation' };
  }

  async refund(request: RefundRequest): Promise<PaymentResult> {
    return {
      success: true,
      transactionId: `manual_ref_${Date.now()}`,
      status: 'success',
      rawResponse: { refundedAmount: request.amount },
    };
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentResult> {
    return { success: true, transactionId, status: 'success' };
  }
}

// Production: Only SSLCommerz gateway is allowed
// Manual gateway removed to enforce strict payment requirement
const gatewayRegistry: Record<string, () => PaymentGateway> = {
  sslcommerz: () => new SSLCommerzGateway(),
};

export function getPaymentGateway(name: string): PaymentGateway {
  const factory = gatewayRegistry[name];
  if (!factory) {
    throw new Error(`Payment gateway "${name}" is not registered. Available: ${Object.keys(gatewayRegistry).join(', ')}`);
  }
  return factory();
}

export function getAvailableGateways(): string[] {
  return Object.keys(gatewayRegistry);
}

export function registerGateway(name: string, factory: () => PaymentGateway): void {
  gatewayRegistry[name] = factory;
}

export function getSSLCommerzGateway(): SSLCommerzGateway {
  return new SSLCommerzGateway();
}
