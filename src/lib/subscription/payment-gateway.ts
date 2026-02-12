/**
 * Payment Gateway Abstraction (Strategy Pattern)
 *
 * Provides a gateway-agnostic interface for payment processing.
 * Each gateway implements the PaymentGateway interface.
 * 
 * Architecture follows the Strategy pattern for easy provider swapping.
 */

import crypto from 'crypto';

export interface CreatePaymentIntent {
  amount: number;
  currency: string;
  description: string;
  metadata: Record<string, string>;
  returnUrl?: string;
  customerId?: string;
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

// Stripe-like gateway implementation
class StripeGateway implements PaymentGateway {
  name = 'stripe';
  private secretKey: string;
  private webhookSecret: string;

  constructor() {
    this.secretKey = process.env.STRIPE_SECRET_KEY ?? '';
    this.webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? '';
  }

  async createPayment(intent: CreatePaymentIntent): Promise<PaymentResult> {
    // In production: call Stripe API
    // stripe.paymentIntents.create({ amount, currency, metadata })
    const transactionId = `pi_${crypto.randomUUID().replace(/-/g, '')}`;

    // Simulated — replace with actual Stripe SDK call
    return {
      success: true,
      transactionId,
      checkoutUrl: `https://checkout.stripe.com/pay/${transactionId}`,
      status: 'pending',
      rawResponse: { intentId: transactionId, ...intent },
    };
  }

  async verifyWebhook(payload: string, signature: string): Promise<WebhookVerification> {
    if (!this.webhookSecret) {
      return { isValid: false };
    }

    const expectedSig = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(payload)
      .digest('hex');

    const isValid = crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSig)
    );

    if (!isValid) return { isValid: false };

    const data = JSON.parse(payload) as Record<string, unknown>;
    return { isValid: true, event: data.type as string, data };
  }

  async refund(request: RefundRequest): Promise<PaymentResult> {
    // In production: call Stripe refund API
    return {
      success: true,
      transactionId: `re_${crypto.randomUUID().replace(/-/g, '')}`,
      status: 'success',
      rawResponse: { refundedAmount: request.amount },
    };
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentResult> {
    // In production: retrieve from Stripe API
    return {
      success: true,
      transactionId,
      status: 'success',
    };
  }
}

// SSLCommerz gateway for BD market
class SSLCommerzGateway implements PaymentGateway {
  name = 'sslcommerz';

  async createPayment(intent: CreatePaymentIntent): Promise<PaymentResult> {
    const transactionId = `ssl_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;

    // In production: call SSLCommerz session API
    return {
      success: true,
      transactionId,
      checkoutUrl: `https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?Q=pay&SESSIONKEY=${transactionId}`,
      status: 'pending',
      rawResponse: { sessionKey: transactionId, ...intent },
    };
  }

  async verifyWebhook(payload: string, _signature: string): Promise<WebhookVerification> {
    const data = JSON.parse(payload) as Record<string, unknown>;
    // SSLCommerz uses IPN validation via verify API
    return { isValid: true, event: 'payment', data };
  }

  async refund(request: RefundRequest): Promise<PaymentResult> {
    return {
      success: true,
      transactionId: `ssl_ref_${Date.now()}`,
      status: 'success',
      rawResponse: { refundedAmount: request.amount, originalTxn: request.transactionId },
    };
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentResult> {
    return { success: true, transactionId, status: 'success' };
  }
}

// bKash mobile payment gateway
class BkashGateway implements PaymentGateway {
  name = 'bkash';

  async createPayment(intent: CreatePaymentIntent): Promise<PaymentResult> {
    const transactionId = `bk_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    return {
      success: true,
      transactionId,
      checkoutUrl: `https://tokenized.sandbox.bka.sh/v1.2.0-beta/checkout/payment/create`,
      status: 'pending',
      rawResponse: { paymentID: transactionId, ...intent },
    };
  }

  async verifyWebhook(payload: string, _signature: string): Promise<WebhookVerification> {
    const data = JSON.parse(payload) as Record<string, unknown>;
    return { isValid: true, event: 'payment', data };
  }

  async refund(request: RefundRequest): Promise<PaymentResult> {
    return {
      success: true,
      transactionId: `bk_ref_${Date.now()}`,
      status: 'success',
      rawResponse: { refundedAmount: request.amount },
    };
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentResult> {
    return { success: true, transactionId, status: 'success' };
  }
}

// Manual / Cash payment (for testing or offline)
class ManualGateway implements PaymentGateway {
  name = 'manual';

  async createPayment(intent: CreatePaymentIntent): Promise<PaymentResult> {
    // Instant approval for manual/testing - no redirect needed
    return {
      success: true,
      transactionId: `manual_${Date.now()}`,
      status: 'success', // Changed from 'pending' to 'success' for immediate approval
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

// Gateway registry for the strategy pattern
const gatewayRegistry: Record<string, () => PaymentGateway> = {
  stripe: () => new StripeGateway(),
  sslcommerz: () => new SSLCommerzGateway(),
  bkash: () => new BkashGateway(),
  manual: () => new ManualGateway(),
};

export function getPaymentGateway(name: string): PaymentGateway {
  const factory = gatewayRegistry[name];
  if (!factory) {
    throw new Error(`Payment gateway "${name}" is not registered`);
  }
  return factory();
}

export function getAvailableGateways(): string[] {
  return Object.keys(gatewayRegistry);
}

export function registerGateway(name: string, factory: () => PaymentGateway): void {
  gatewayRegistry[name] = factory;
}
