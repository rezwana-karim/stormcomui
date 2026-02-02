/**
 * Cart Service
 * 
 * Handles shopping cart CRUD operations with multi-tenant isolation.
 * 
 * Features:
 * - Guest and authenticated user cart management
 * - Multi-vendor cart support
 * - Cart merging on login
 * - Checkout initiation tracking
 * - Cart expiration management
 * 
 * @module services/cart/cart.service
 */

import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import type { Cart, CartItem, CartStatus, Prisma } from '@prisma/client';
import type { CartWithItems, AddToCartInput, UpdateCartItemInput } from './types';

// ============================================================================
// Types
// ============================================================================

export interface CreateCartInput {
  sessionId: string;
  userId?: string | null;
  storeId?: string | null;
  email?: string | null;
  phone?: string | null;
  messengerPsid?: string | null;
  currency?: string;
  source?: string;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface CartItemInput {
  productId: string;
  variantId?: string | null;
  storeId: string;
  productName: string;
  variantName?: string | null;
  sku: string;
  image?: string | null;
  price: number;
  compareAtPrice?: number | null;
  quantity: number;
  options?: Record<string, string> | null;
}

// ============================================================================
// Cart Service
// ============================================================================

class CartServiceImpl {
  // --------------------------------------------------------------------------
  // Cart CRUD
  // --------------------------------------------------------------------------

  /**
   * Get or create a cart for the given session/user
   */
  async getOrCreateCart(
    sessionId: string,
    options?: {
      userId?: string | null;
      storeId?: string | null;
      createIfMissing?: boolean;
    }
  ): Promise<CartWithItems | null> {
    const { userId, storeId, createIfMissing = true } = options || {};

    // Try to find existing active cart
    let cart = await this.findActiveCart(sessionId, userId);

    // Create new cart if needed
    if (!cart && createIfMissing) {
      cart = await this.createCart({
        sessionId,
        userId,
        storeId,
      });
    }

    return cart;
  }

  /**
   * Find an active cart by session or user
   */
  async findActiveCart(
    sessionId: string,
    userId?: string | null
  ): Promise<CartWithItems | null> {
    // First try to find by session
    let cart = await prisma.cart.findFirst({
      where: {
        sessionId,
        status: 'ACTIVE',
      },
      include: {
        items: true,
      },
    });

    // If user is logged in, also check for their cart
    if (!cart && userId) {
      cart = await prisma.cart.findFirst({
        where: {
          userId,
          status: 'ACTIVE',
        },
        include: {
          items: true,
        },
      });
    }

    return cart as CartWithItems | null;
  }

  /**
   * Create a new cart
   */
  async createCart(input: CreateCartInput): Promise<CartWithItems> {
    const cart = await prisma.cart.create({
      data: {
        sessionId: input.sessionId,
        userId: input.userId,
        storeId: input.storeId,
        email: input.email,
        phone: input.phone,
        messengerPsid: input.messengerPsid,
        currency: input.currency || 'USD',
        source: input.source,
        utmSource: input.utmSource,
        utmMedium: input.utmMedium,
        utmCampaign: input.utmCampaign,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        status: 'ACTIVE',
        subtotal: 0,
        taxAmount: 0,
        discountAmount: 0,
        shippingAmount: 0,
        totalValue: 0,
      },
      include: {
        items: true,
      },
    });

    logger.info('Cart created', { cartId: cart.id, sessionId: input.sessionId });

    return cart as CartWithItems;
  }

  /**
   * Get cart by ID
   */
  async getCartById(cartId: string): Promise<CartWithItems | null> {
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: { items: true },
    });

    return cart as CartWithItems | null;
  }

  // --------------------------------------------------------------------------
  // Cart Items
  // --------------------------------------------------------------------------

  /**
   * Add item to cart
   */
  async addItem(cartId: string, item: CartItemInput): Promise<CartWithItems> {
    // Check for existing item
    const existingItem = await prisma.cartItem.findFirst({
      where: {
        cartId,
        productId: item.productId,
        variantId: item.variantId,
      },
    });

    if (existingItem) {
      // Update quantity
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: existingItem.quantity + item.quantity,
          subtotal: (existingItem.quantity + item.quantity) * item.price,
        },
      });
    } else {
      // Create new item
      await prisma.cartItem.create({
        data: {
          cartId,
          productId: item.productId,
          variantId: item.variantId,
          storeId: item.storeId,
          productName: item.productName,
          variantName: item.variantName,
          sku: item.sku,
          image: item.image,
          price: item.price,
          compareAtPrice: item.compareAtPrice,
          quantity: item.quantity,
          subtotal: item.price * item.quantity,
          options: item.options ? JSON.stringify(item.options) : null,
        },
      });
    }

    // Recalculate cart totals
    return this.recalculateTotals(cartId);
  }

  /**
   * Update item quantity
   */
  async updateItemQuantity(
    cartId: string,
    itemId: string,
    quantity: number
  ): Promise<CartWithItems> {
    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cartId },
    });

    if (!item) {
      throw new Error('Cart item not found');
    }

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: itemId } });
    } else {
      await prisma.cartItem.update({
        where: { id: itemId },
        data: {
          quantity,
          subtotal: item.price * quantity,
        },
      });
    }

    return this.recalculateTotals(cartId);
  }

  /**
   * Remove item from cart
   */
  async removeItem(cartId: string, itemId: string): Promise<CartWithItems> {
    await prisma.cartItem.deleteMany({
      where: { id: itemId, cartId },
    });

    return this.recalculateTotals(cartId);
  }

  /**
   * Clear all items from cart
   */
  async clearCart(cartId: string): Promise<CartWithItems> {
    await prisma.cartItem.deleteMany({
      where: { cartId },
    });

    return this.recalculateTotals(cartId);
  }

  // --------------------------------------------------------------------------
  // Cart Updates
  // --------------------------------------------------------------------------

  /**
   * Update cart contact information
   */
  async updateContact(
    cartId: string,
    data: {
      email?: string | null;
      phone?: string | null;
      messengerPsid?: string | null;
    }
  ): Promise<CartWithItems> {
    await prisma.cart.update({
      where: { id: cartId },
      data,
    });

    const cart = await this.getCartById(cartId);
    if (!cart) throw new Error('Cart not found');
    return cart;
  }

  /**
   * Apply discount code to cart
   */
  async applyDiscount(
    cartId: string,
    discountCode: string,
    discountAmount: number
  ): Promise<CartWithItems> {
    await prisma.cart.update({
      where: { id: cartId },
      data: {
        discountCode,
        discountAmount,
      },
    });

    return this.recalculateTotals(cartId);
  }

  /**
   * Remove discount from cart
   */
  async removeDiscount(cartId: string): Promise<CartWithItems> {
    await prisma.cart.update({
      where: { id: cartId },
      data: {
        discountCode: null,
        discountAmount: 0,
      },
    });

    return this.recalculateTotals(cartId);
  }

  // --------------------------------------------------------------------------
  // Cart Lifecycle
  // --------------------------------------------------------------------------

  /**
   * Initiate checkout - marks when user started checkout
   */
  async initiateCheckout(
    cartId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<CartWithItems> {
    await prisma.cart.update({
      where: { id: cartId },
      data: {
        status: 'CHECKOUT_INITIATED', // Mark status as checkout initiated
        checkoutInitiatedAt: new Date(),
        ...(ipAddress && { ipAddress }),
        ...(userAgent && { userAgent }),
      },
    });

    // Create event
    await prisma.abandonedCartEvent.create({
      data: {
        cartId,
        eventType: 'checkout_initiated',
      },
    });

    const cart = await this.getCartById(cartId);
    if (!cart) throw new Error('Cart not found');
    return cart;
  }

  /**
   * Mark cart as abandoned
   */
  async markAsAbandoned(cartId: string): Promise<void> {
    await prisma.cart.update({
      where: { id: cartId },
      data: {
        status: 'ABANDONED',
        abandonedAt: new Date(),
      },
    });

    await prisma.abandonedCartEvent.create({
      data: {
        cartId,
        eventType: 'abandoned',
      },
    });

    logger.info('Cart marked as abandoned', { cartId });
  }

  /**
   * Mark cart as recovered (user returned via recovery link)
   */
  async markAsRecovered(cartId: string, channel: string): Promise<CartWithItems> {
    await prisma.cart.update({
      where: { id: cartId },
      data: {
        status: 'RECOVERED',
        recoveredAt: new Date(),
      },
    });

    await prisma.abandonedCartEvent.create({
      data: {
        cartId,
        eventType: 'recovered',
        channel: channel as never, // RecoveryChannel type
      },
    });

    const cart = await this.getCartById(cartId);
    if (!cart) throw new Error('Cart not found');

    logger.info('Cart recovered', { cartId, channel });
    return cart;
  }

  /**
   * Convert cart to order
   */
  async convertToOrder(cartId: string, orderId: string): Promise<void> {
    await prisma.cart.update({
      where: { id: cartId },
      data: {
        status: 'CONVERTED',
        convertedAt: new Date(),
        orderId,
      },
    });

    await prisma.abandonedCartEvent.create({
      data: {
        cartId,
        eventType: 'converted',
      },
    });

    logger.info('Cart converted to order', { cartId, orderId });
  }

  /**
   * Merge guest cart into user cart on login
   */
  async mergeGuestCart(guestSessionId: string, userId: string): Promise<CartWithItems | null> {
    const guestCart = await this.findActiveCart(guestSessionId);
    if (!guestCart || guestCart.items.length === 0) {
      return null;
    }

    // Find or create user cart
    const userCart = await prisma.cart.findFirst({
      where: { userId, status: 'ACTIVE' },
      include: { items: true },
    });

    if (!userCart) {
      // Assign guest cart to user
      await prisma.cart.update({
        where: { id: guestCart.id },
        data: { userId },
      });
      return guestCart;
    }

    // Merge items
    for (const item of guestCart.items) {
      await this.addItem(userCart.id, {
        productId: item.productId,
        variantId: item.variantId,
        storeId: item.storeId,
        productName: item.productName,
        variantName: item.variantName,
        sku: item.sku,
        image: item.image,
        price: item.price,
        compareAtPrice: item.compareAtPrice,
        quantity: item.quantity,
        options: item.options ? JSON.parse(item.options) : null,
      });
    }

    // Mark guest cart as merged
    await prisma.cart.update({
      where: { id: guestCart.id },
      data: { status: 'MERGED' },
    });

    logger.info('Guest cart merged', {
      guestCartId: guestCart.id,
      userCartId: userCart.id,
      itemsMerged: guestCart.items.length,
    });

    return this.getCartById(userCart.id);
  }

  /**
   * Get carts by vendor (for multi-vendor cart splitting)
   */
  async splitCartByVendor(cartId: string): Promise<Map<string, CartItem[]>> {
    const cart = await this.getCartById(cartId);
    if (!cart) {
      throw new Error('Cart not found');
    }

    const byVendor = new Map<string, CartItem[]>();
    for (const item of cart.items) {
      const existing = byVendor.get(item.storeId) || [];
      existing.push(item);
      byVendor.set(item.storeId, existing);
    }

    return byVendor;
  }

  // --------------------------------------------------------------------------
  // Cleanup
  // --------------------------------------------------------------------------

  /**
   * Clean up expired carts
   */
  async cleanupExpiredCarts(): Promise<number> {
    const result = await prisma.cart.updateMany({
      where: {
        status: { in: ['ACTIVE', 'ABANDONED'] },
        expiresAt: { lte: new Date() },
      },
      data: {
        status: 'EXPIRED',
      },
    });

    if (result.count > 0) {
      logger.info('Cleaned up expired carts', { count: result.count });
    }

    return result.count;
  }

  // --------------------------------------------------------------------------
  // Private Helpers
  // --------------------------------------------------------------------------

  /**
   * Recalculate cart totals
   */
  private async recalculateTotals(cartId: string): Promise<CartWithItems> {
    const items = await prisma.cartItem.findMany({
      where: { cartId },
    });

    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);

    // Get current cart for discount
    const currentCart = await prisma.cart.findUnique({
      where: { id: cartId },
    });

    const discountAmount = currentCart?.discountAmount || 0;
    const taxAmount = currentCart?.taxAmount || 0;
    const shippingAmount = currentCart?.shippingAmount || 0;

    const totalValue = Math.max(0, subtotal - discountAmount + taxAmount + shippingAmount);

    await prisma.cart.update({
      where: { id: cartId },
      data: {
        subtotal,
        totalValue,
      },
    });

    const cart = await this.getCartById(cartId);
    if (!cart) throw new Error('Cart not found');
    return cart;
  }

  // --------------------------------------------------------------------------
  // Event Logging
  // --------------------------------------------------------------------------

  /**
   * Log a cart event for analytics and audit trail
   */
  async logCartEvent(
    cartId: string,
    eventType: string,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    try {
      await prisma.abandonedCartEvent.create({
        data: {
          cartId,
          eventType,
          metadata: metadata ? JSON.stringify(metadata) : null,
        },
      });

      logger.debug('Cart event logged', { cartId, eventType });
    } catch (error) {
      logger.error('Failed to log cart event', { cartId, eventType, error });
    }
  }
}

// ============================================================================
// Export Singleton
// ============================================================================

export const cartService = new CartServiceImpl();
export { CartServiceImpl as CartService };
