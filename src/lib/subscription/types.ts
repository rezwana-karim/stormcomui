/**
 * Subscription System Type Definitions
 *
 * Centralized types for the subscription management system.
 */

import type {
  SubscriptionStatus,
  SubscriptionPlanTier,
  BillingCycle,
  SubscriptionChangeType,
  SubPaymentStatus,
} from '@prisma/client';

export type {
  SubscriptionStatus,
  SubscriptionPlanTier,
  BillingCycle,
  SubscriptionChangeType,
  SubPaymentStatus,
};

export interface FeatureLimits {
  maxProducts: number;
  maxStaff: number;
  storageLimitMb: number;
  maxOrders: number;
  posEnabled: boolean;
  accountingEnabled: boolean;
  customDomainEnabled: boolean;
  apiAccessEnabled: boolean;
}

export interface SubscriptionWithPlan {
  id: string;
  storeId: string;
  planId: string;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  currentPrice: number;
  priceOverride: number | null;
  trialStartedAt: Date | null;
  trialEndsAt: Date | null;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  graceEndsAt: Date | null;
  cancelledAt: Date | null;
  suspendedAt: Date | null;
  autoRenew: boolean;
  cancelAtPeriodEnd: boolean;
  featureOverrides: string | null;
  failedPaymentCount: number;
  plan: {
    id: string;
    name: string;
    slug: string;
    tier: SubscriptionPlanTier;
    monthlyPrice: number;
    yearlyPrice: number;
    maxProducts: number;
    maxStaff: number;
    storageLimitMb: number;
    maxOrders: number;
    posEnabled: boolean;
    accountingEnabled: boolean;
    customDomainEnabled: boolean;
    apiAccessEnabled: boolean;
    features: string | null;
    badge: string | null;
  };
}

export interface SubscriptionDashboardData {
  subscription: SubscriptionWithPlan | null;
  currentPlan: string;
  status: SubscriptionStatus;
  expiryDate: Date | null;
  remainingDays: number;
  isExpiringSoon: boolean;
  featureLimits: FeatureLimits;
  usage: {
    productsUsed: number;
    staffUsed: number;
    ordersUsed: number;
  };
}

export interface PaymentCheckoutRequest {
  planId: string;
  billingCycle: BillingCycle;
  gateway: string;
  returnUrl?: string;
}

export interface PaymentGatewayResult {
  success: boolean;
  transactionId?: string;
  checkoutUrl?: string;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentWebhookPayload {
  gateway: string;
  event: string;
  transactionId: string;
  status: SubPaymentStatus;
  amount: number;
  currency: string;
  metadata?: Record<string, unknown>;
  signature?: string;
  rawBody?: string;
}

export interface RevenueAnalytics {
  mrr: number;
  arr: number;
  activeSubscriptions: number;
  trialUsers: number;
  expiredUsers: number;
  suspendedUsers: number;
  revenueByMonth: { month: string; revenue: number }[];
  paymentFailureRate: number;
  upgradeCount: number;
  downgradeCount: number;
  churnRate: number;
}

export interface SubscriptionReminderConfig {
  daysBeforeExpiry: number[];
  graceWarningEnabled: boolean;
}

export const DEFAULT_REMINDER_CONFIG: SubscriptionReminderConfig = {
  daysBeforeExpiry: [5, 2, 0],
  graceWarningEnabled: true,
};
