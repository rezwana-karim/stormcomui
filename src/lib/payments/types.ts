/**
 * Payment Gateway Types
 * Shared type definitions for payment processing
 */

export type PaymentGateway = 'STRIPE' | 'SSLCOMMERZ' | 'BKASH' | 'NAGAD' | 'ROCKET' | 'MANUAL';
export type PaymentMethod = 'CREDIT_CARD' | 'DEBIT_CARD' | 'MOBILE_BANKING' | 'BANK_TRANSFER' | 'CASH_ON_DELIVERY';
export type PaymentStatus = 'PENDING' | 'AUTHORIZED' | 'PAID' | 'FAILED' | 'REFUNDED' | 'DISPUTED';

export interface CreatePaymentParams {
  orderId: string;
  amount: number;
  currency: string;
  gateway: PaymentGateway;
  method: PaymentMethod;
  customerId?: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  organizationId: string;
  storeId: string;
  metadata?: Record<string, any>;
}

export interface PaymentResult {
  success: boolean;
  paymentId: string;
  transactionId?: string;
  status: PaymentStatus;
  data?: any;
  error?: {
    code: string;
    message: string;
  };
}

export interface SSLCommerzPaymentResult extends PaymentResult {
  type: 'sslcommerz';
  gatewayPageURL?: string;
  sessionKey?: string;
}

export interface RefundParams {
  paymentId: string;
  orderId: string;
  amount: number;
  reason?: string;
  organizationId: string;
}

export interface RefundResult {
  success: boolean;
  refundId?: string;
  status: string;
  error?: {
    code: string;
    message: string;
  };
}

export interface PaymentConfiguration {
  id: string;
  organizationId: string;
  gateway: PaymentGateway;
  isActive: boolean;
  isTestMode: boolean;
  config: Record<string, any>;
}
