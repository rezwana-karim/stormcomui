/**
 * Order Status Constants
 * 
 * Centralized definitions for order and payment statuses with WCAG AA compliant colors.
 * 
 * IMPORTANT: All color combinations tested for 4.5:1 contrast ratio (WCAG AA standard).
 * Do NOT use /10 alpha values as they fail accessibility tests.
 */

import { OrderStatus, PaymentStatus } from '@prisma/client';

/**
 * WCAG AA Compliant Status Colors
 * 
 * All color combinations achieve 4.5:1 contrast ratio minimum.
 * Tested with WebAIM Contrast Checker.
 */
export const ORDER_STATUS_STYLES = {
  PENDING: {
    bg: 'bg-yellow-100',
    text: 'text-yellow-900',
    border: 'border-yellow-300',
    icon: 'text-yellow-700',
    label: 'Pending',
    description: 'Order received, awaiting payment',
  },
  PAYMENT_FAILED: {
    bg: 'bg-red-100',
    text: 'text-red-900',
    border: 'border-red-300',
    icon: 'text-red-700',
    label: 'Payment Failed',
    description: 'Payment could not be processed',
  },
  PAID: {
    bg: 'bg-green-100',
    text: 'text-green-900',
    border: 'border-green-300',
    icon: 'text-green-700',
    label: 'Paid',
    description: 'Payment confirmed',
  },
  PROCESSING: {
    bg: 'bg-purple-100',
    text: 'text-purple-900',
    border: 'border-purple-300',
    icon: 'text-purple-700',
    label: 'Processing',
    description: 'Order is being prepared',
  },
  SHIPPED: {
    bg: 'bg-indigo-100',
    text: 'text-indigo-900',
    border: 'border-indigo-300',
    icon: 'text-indigo-700',
    label: 'Shipped',
    description: 'Order dispatched for delivery',
  },
  DELIVERED: {
    bg: 'bg-green-100',
    text: 'text-green-900',
    border: 'border-green-300',
    icon: 'text-green-700',
    label: 'Delivered',
    description: 'Order delivered to customer',
  },
  CANCELED: {
    bg: 'bg-gray-100',
    text: 'text-gray-900',
    border: 'border-gray-300',
    icon: 'text-gray-700',
    label: 'Canceled',
    description: 'Order canceled',
  },
  REFUNDED: {
    bg: 'bg-orange-100',
    text: 'text-orange-900',
    border: 'border-orange-300',
    icon: 'text-orange-700',
    label: 'Refunded',
    description: 'Payment refunded to customer',
  },
} as const;

export const PAYMENT_STATUS_STYLES = {
  PENDING: {
    bg: 'bg-yellow-100',
    text: 'text-yellow-900',
    border: 'border-yellow-300',
    icon: 'text-yellow-700',
    label: 'Pending',
    description: 'Awaiting payment',
  },
  AUTHORIZED: {
    bg: 'bg-blue-100',
    text: 'text-blue-900',
    border: 'border-blue-300',
    icon: 'text-blue-700',
    label: 'Authorized',
    description: 'Payment authorized',
  },
  PAID: {
    bg: 'bg-green-100',
    text: 'text-green-900',
    border: 'border-green-300',
    icon: 'text-green-700',
    label: 'Paid',
    description: 'Payment completed',
  },
  FAILED: {
    bg: 'bg-red-100',
    text: 'text-red-900',
    border: 'border-red-300',
    icon: 'text-red-700',
    label: 'Failed',
    description: 'Payment failed',
  },
  REFUNDED: {
    bg: 'bg-orange-100',
    text: 'text-orange-900',
    border: 'border-orange-300',
    icon: 'text-orange-700',
    label: 'Refunded',
    description: 'Payment refunded',
  },
  DISPUTED: {
    bg: 'bg-purple-100',
    text: 'text-purple-900',
    border: 'border-purple-300',
    icon: 'text-purple-700',
    label: 'Disputed',
    description: 'Payment under dispute',
  },
} as const;

/**
 * Get badge classes for order status.
 */
export function getOrderStatusBadgeClasses(status: OrderStatus): string {
  const styles = ORDER_STATUS_STYLES[status];
  
  // Safety check: fallback to neutral colors if status not found
  if (!styles) {
    console.warn(`Unknown order status: ${status}, using fallback styling`);
    return 'bg-gray-100 text-gray-900 border border-gray-300';
  }
  
  return `${styles.bg} ${styles.text} border ${styles.border}`;
}

/**
 * Get badge classes for payment status.
 */
export function getPaymentStatusBadgeClasses(status: PaymentStatus): string {
  const styles = PAYMENT_STATUS_STYLES[status];
  
  // Safety check: fallback to neutral colors if status not found
  if (!styles) {
    console.warn(`Unknown payment status: ${status}, using fallback styling`);
    return 'bg-gray-100 text-gray-900 border border-gray-300';
  }
  
  return `${styles.bg} ${styles.text} border ${styles.border}`;
}

/**
 * Valid order status transitions.
 */
export const VALID_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['PAID', 'PROCESSING', 'PAYMENT_FAILED', 'CANCELED'] as const,
  PAYMENT_FAILED: ['PENDING', 'PAID', 'CANCELED'] as const,
  PAID: ['PROCESSING', 'REFUNDED'] as const,
  PROCESSING: ['SHIPPED', 'CANCELED'] as const,
  SHIPPED: ['DELIVERED'] as const,
  DELIVERED: ['REFUNDED'] as const,
  CANCELED: [] as const,
  REFUNDED: [] as const,
} as const;

/**
 * Order constants for pagination, polling, etc.
 */
export const ORDER_CONSTANTS = {
  PAGINATION: {
    DEFAULT_PAGE_SIZE: 50,
    MAX_PAGE_SIZE: 100,
    MIN_PAGE_SIZE: 10,
  },
  POLLING: {
    INTERVAL_MS: 30_000,
    ENABLED_BY_DEFAULT: true,
  },
  SEARCH: {
    DEBOUNCE_MS: 300,
    MIN_CHARACTERS: 2,
  },
  CSV: {
    MAX_EXPORT_ROWS: 10_000,
    FILENAME_PREFIX: 'orders-export',
  },
  REFUND: {
    MIN_AMOUNT: 0.01,
    MIN_REASON_LENGTH: 10,
    MAX_REASON_LENGTH: 500,
  },
} as const;
