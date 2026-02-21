/**
 * Subscription System - Public API
 *
 * Barrel export for the subscription management system.
 */

export {
  isValidTransition,
  getValidNextStates,
  canAccessStore,
  isReadOnlyAccess,
  isFullyBlocked,
  getRemainingDays,
  isExpiringSoon,
  getExpiryDate,
} from './state-machine';

export {
  getEffectiveFeatureLimits,
  canCreateProduct,
  canAddStaff,
  canCreateOrder,
  canUseFeature,
  getUsageStats,
} from './feature-enforcer';

export {
  getSubscription,
  getDashboardData,
  createTrialSubscription,
  upgradePlan,
  scheduleDowngrade,
  cancelSubscription,
  extendSubscription,
  suspendSubscription,
  reactivateSubscription,
  processPaymentCheckout,
  handlePaymentWebhook,
  getBillingHistory,
  getAvailablePlans,
  calculateBillingPeriodEnd,
  calculateTrialAndBillingDates,
} from './billing-service';

export {
  getPaymentGateway,
  getAvailableGateways,
  registerGateway,
  getSSLCommerzGateway,
} from './payment-gateway';
export type {
  PaymentGateway as PaymentGatewayInterface,
  PaymentResult,
  CreatePaymentIntent,
} from './payment-gateway';

export {
  notifyExpiryWarning,
  notifyGracePeriod,
  notifyPaymentSuccess,
  notifyPaymentFailure,
  notifySubscriptionExpired,
  notifySubscriptionSuspended,
} from './notification-service';

export {
  getRevenueAnalytics,
  getSubscriptionsByStatus,
  getSubscriptionsForAdmin,
  exportSubscriptionReport,
  exportPaymentReport,
} from './analytics';

export {
  processExpiredTrials,
  processExpiringSubscriptions,
  processGracePeriodExpiry,
  sendExpiryReminders,
  retryFailedPayments,
  processScheduledDowngrades,
  processAutoRenewals,
} from './cron-jobs';

export {
  checkSubscriptionAccess,
  withSubscriptionCheck,
  withFeatureGate,
} from './middleware';

export type {
  FeatureLimits,
  SubscriptionWithPlan,
  SubscriptionDashboardData,
  PaymentCheckoutRequest,
  PaymentGatewayResult,
  RevenueAnalytics,
  SubscriptionReminderConfig,
} from './types';
