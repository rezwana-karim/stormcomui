/**
 * Cart Service Types
 * 
 * Type definitions for the Abandoned Cart Recovery system.
 * 
 * @module lib/services/cart/types
 */

import { CartStatus, RecoveryChannel, RecoveryMessageStatus, DiscountType } from '@prisma/client';

// ============================================================================
// Cart Types
// ============================================================================

/**
 * Input for creating a new cart
 */
export interface CreateCartInput {
  /** Store ID (optional for multi-vendor platform carts) */
  storeId?: string;
  /** User ID (for logged-in users) */
  userId?: string;
  /** Session ID (required for guest tracking) */
  sessionId: string;
  /** User's email for recovery */
  email?: string;
  /** User's phone for SMS recovery */
  phone?: string;
  /** Facebook Messenger PSID */
  messengerPsid?: string;
  /** Currency code */
  currency?: string;
  /** Cart origin source */
  source?: string;
  /** UTM parameters */
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  /** Client info */
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Input for adding an item to cart
 */
export interface AddToCartInput {
  /** Product ID */
  productId: string;
  /** Variant ID (optional) */
  variantId?: string;
  /** Store/vendor ID */
  storeId: string;
  /** Quantity to add */
  quantity: number;
  /** Unit price */
  price: number;
  /** Compare at price (original price for discounts) */
  compareAtPrice?: number;
  /** Product name (snapshot) */
  productName: string;
  /** Variant name (snapshot) */
  variantName?: string;
  /** SKU */
  sku: string;
  /** Product image URL */
  image?: string;
  /** Selected options (JSON) */
  options?: Record<string, string>;
}

/**
 * Input for updating cart item quantity
 */
export interface UpdateCartItemInput {
  /** Cart item ID */
  itemId: string;
  /** New quantity (0 to remove) */
  quantity: number;
}

/**
 * Cart with items - matches Prisma Cart with items include
 * Note: itemCount is computed from items.length
 */
export interface CartWithItems {
  id: string;
  storeId: string | null;
  userId: string | null;
  sessionId: string;
  email: string | null;
  phone: string | null;
  messengerPsid: string | null;
  status: CartStatus;
  currency: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  shippingAmount: number;
  totalValue: number;
  discountCode: string | null;
  source: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  checkoutInitiatedAt: Date | null;
  abandonedAt: Date | null;
  recoveredAt: Date | null;
  convertedAt: Date | null;
  expiresAt: Date | null;
  orderId: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: CartItemPrisma[];
}

/**
 * Cart item as returned by Prisma - options is stored as JSON string
 */
export interface CartItemPrisma {
  id: string;
  cartId: string;
  productId: string;
  variantId: string | null;
  storeId: string;
  productName: string;
  variantName: string | null;
  sku: string;
  image: string | null;
  price: number;
  compareAtPrice: number | null;
  quantity: number;
  subtotal: number;
  options: string | null;  // JSON string in Prisma
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Cart item data with parsed options (for application use)
 */
export interface CartItemData extends Omit<CartItemPrisma, 'options'> {
  options: Record<string, string> | null;
}

/**
 * Cart split by vendor (for multi-vendor recovery)
 */
export interface VendorCartSplit {
  storeId: string;
  items: CartItemPrisma[];
  subtotal: number;
  itemCount: number;
}

// ============================================================================
// Recovery Types
// ============================================================================

/**
 * Recovery message input
 */
export interface CreateRecoveryMessageInput {
  cartId: string;
  storeId: string;
  channel: RecoveryChannel;
  sequenceNumber?: number;
  discountCode?: string;
  discountType?: DiscountType;
  discountValue?: number;
  scheduledFor?: Date;
  templateId?: string;
}

/**
 * Recovery token generation input
 */
export interface GenerateRecoveryTokenInput {
  cartId: string;
  storeId: string;
  expiresInHours?: number;
  maxUses?: number;
}

/**
 * Validated recovery token result
 */
export interface ValidatedRecoveryToken {
  isValid: boolean;
  error?: string;
  cartId?: string;
  storeId?: string;
  tokenId?: string;
  isExpired?: boolean;
  isUsed?: boolean;
}

/**
 * Messenger recovery message template
 */
export interface MessengerRecoveryTemplate {
  /** Generic template elements */
  elements: MessengerTemplateElement[];
  /** Quick reply buttons */
  quickReplies?: MessengerQuickReply[];
}

/**
 * Messenger template element (product card)
 */
export interface MessengerTemplateElement {
  title: string;
  subtitle?: string;
  imageUrl?: string;
  buttons: MessengerButton[];
}

/**
 * Messenger button
 */
export interface MessengerButton {
  type: 'web_url' | 'postback';
  title: string;
  url?: string;
  payload?: string;
}

/**
 * Messenger quick reply
 */
export interface MessengerQuickReply {
  contentType: 'text' | 'user_phone_number' | 'user_email';
  title?: string;
  payload?: string;
}

// ============================================================================
// Configuration Types
// ============================================================================

/**
 * Vendor recovery configuration
 */
export interface VendorRecoverySettings {
  storeId: string;
  isEnabled: boolean;
  enableMessenger: boolean;
  enableEmail: boolean;
  enableSms: boolean;
  enableRetargeting: boolean;
  abandonmentDelayMinutes: number;
  firstReminderDelayMinutes: number;
  secondReminderDelayMinutes: number;
  maxRecoveryAttempts: number;
  enableDiscount: boolean;
  discountType: DiscountType;
  discountValue: number;
  discountExpiryHours: number;
  tokenExpiryHours: number;
  maxMessagesPerDay: number;
  maxMessagesPerUser: number;
  trackPixelEvents: boolean;
  messengerFirstTemplate?: MessengerRecoveryTemplate;
  messengerSecondTemplate?: MessengerRecoveryTemplate;
}

// ============================================================================
// Analytics Types
// ============================================================================

/**
 * Recovery analytics data
 */
export interface RecoveryAnalyticsData {
  storeId: string;
  date: Date;
  totalCarts: number;
  abandonedCarts: number;
  abandonedValue: number;
  recoveryMessagesSent: number;
  recoveryMessagesDelivered: number;
  recoveryClicks: number;
  recoveryConversions: number;
  recoveredValue: number;
  messengerSent: number;
  messengerClicks: number;
  messengerConversions: number;
  emailSent: number;
  emailClicks: number;
  emailConversions: number;
  averageOrderValue: number;
  conversionRate: number;
  clickRate: number;
}

/**
 * Recovery summary metrics
 */
export interface RecoverySummaryMetrics {
  period: 'day' | 'week' | 'month';
  totalAbandonedCarts: number;
  totalAbandonedValue: number;
  totalRecoveryAttempts: number;
  totalRecoveredCarts: number;
  totalRecoveredValue: number;
  overallConversionRate: number;
  revenueRecoveryRate: number;
  averageTimeToRecovery: number;
  channelBreakdown: {
    channel: RecoveryChannel;
    sent: number;
    clicked: number;
    converted: number;
    revenue: number;
  }[];
}

// ============================================================================
// Event Types
// ============================================================================

/**
 * Cart event types
 */
export type CartEventType =
  | 'cart_created'
  | 'item_added'
  | 'item_updated'
  | 'item_removed'
  | 'checkout_initiated'
  | 'abandoned'
  | 'recovery_scheduled'
  | 'recovery_sent'
  | 'recovery_delivered'
  | 'recovery_clicked'
  | 'recovered'
  | 'converted'
  | 'expired'
  | 'merged';

/**
 * Cart event payload
 */
export interface CartEventPayload {
  cartId: string;
  eventType: CartEventType;
  timestamp: Date;
  channel?: RecoveryChannel;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}
