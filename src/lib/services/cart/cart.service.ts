/**
 * Cart Persistence Service
 * 
 * Production-grade cart management for abandoned cart recovery.
 * Handles persistent cart storage, guest-to-user merging, and multi-vendor cart splitting.
 * 
 * @module lib/services/cart/cart.service
 */

import { prisma } from '@/lib/prisma';
import { CartStatus, Prisma } from '@prisma/client';
import { logger } from '@/lib/logger';
import {
  CreateCartInput,
  AddToCartInput,
  UpdateCartItemInput,
  CartWithItems,
  CartItemData,
  VendorCartSplit,
  CartEventType,
} from './types';

// ============================================================================
// Constants
// ============================================================================

/** Default cart expiration in hours */
const DEFAULT_CART_EXPIRY_HOURS = 168; // 7 days

/** Maximum items per cart */
const MAX_CART_ITEMS = 100;

/** Maximum quantity per item */
const MAX_ITEM_QUANTITY = 99;

// ============================================================================
// Cart Service Class
// ============================================================================

export class CartService {
  /**
   * Get or create a cart for the given session/user
   */
  async getOrCreateCart(input: CreateCartInput): Promise<CartWithItems> {
    const { sessionId, userId, storeId, ...rest } = input;

    // First, try to find an active cart
    let cart = await this.findActiveCart(sessionId, userId);

    if (!cart) {
      // Create new cart
      cart = await this.createCart({
        sessionId,
        userId,
        storeId,
        ...rest,
      });

      // Log cart creation event
      await this.logCartEvent(cart.id, 'cart_created', {
        sessionId,
        userId,
        source: input.source,
      });
    }

    return this.formatCartWithItems(cart);
  }

  /**
   * Find an active cart by session or user ID
   */
  async findActiveCart(
    sessionId: string,
    userId?: string | null
  ): Promise<Prisma.CartGetPayload<{ include: { items: true } }> | null> {
    // If user is logged in, prioritize user's cart
    if (userId) {
      const userCart = await prisma.cart.findFirst({
        where: {
          userId,
          status: { in: ['ACTIVE', 'CHECKOUT_INITIATED'] },
        },
        include: { items: true },
        orderBy: { updatedAt: 'desc' },
      });

      if (userCart) {
        return userCart;
      }
    }

    // Fall back to session-based cart
    const sessionCart = await prisma.cart.findFirst({
      where: {
        sessionId,
        status: { in: ['ACTIVE', 'CHECKOUT_INITIATED'] },
      },
      include: { items: true },
      orderBy: { updatedAt: 'desc' },
    });

    return sessionCart;
  }

  /**
   * Create a new cart
   */
  private async createCart(
    input: CreateCartInput
  ): Promise<Prisma.CartGetPayload<{ include: { items: true } }>> {
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + DEFAULT_CART_EXPIRY_HOURS);

    return prisma.cart.create({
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
        expiresAt,
      },
      include: { items: true },
    });
  }

  /**
   * Add item to cart
   */
  async addItem(cartId: string, input: AddToCartInput): Promise<CartWithItems> {
    // Validate quantity
    if (input.quantity <= 0 || input.quantity > MAX_ITEM_QUANTITY) {
      throw new Error(`Quantity must be between 1 and ${MAX_ITEM_QUANTITY}`);
    }

    // Get cart to check item count
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: { items: true },
    });

    if (!cart) {
      throw new Error('Cart not found');
    }

    if (cart.status !== 'ACTIVE' && cart.status !== 'CHECKOUT_INITIATED') {
      throw new Error('Cannot modify cart in current status');
    }

    if (cart.items.length >= MAX_CART_ITEMS) {
      throw new Error(`Maximum ${MAX_CART_ITEMS} items per cart`);
    }

    // Check if item already exists
    const existingItem = cart.items.find(
      (item) =>
        item.productId === input.productId &&
        item.variantId === (input.variantId || null)
    );

    if (existingItem) {
      // Update quantity
      const newQuantity = existingItem.quantity + input.quantity;
      if (newQuantity > MAX_ITEM_QUANTITY) {
        throw new Error(`Maximum quantity is ${MAX_ITEM_QUANTITY}`);
      }

      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: newQuantity,
          subtotal: newQuantity * input.price,
        },
      });
    } else {
      // Add new item
      await prisma.cartItem.create({
        data: {
          cartId,
          productId: input.productId,
          variantId: input.variantId,
          storeId: input.storeId,
          productName: input.productName,
          variantName: input.variantName,
          sku: input.sku,
          image: input.image,
          price: input.price,
          compareAtPrice: input.compareAtPrice,
          quantity: input.quantity,
          subtotal: input.quantity * input.price,
          options: input.options ? JSON.stringify(input.options) : null,
        },
      });
    }

    // Update cart totals
    const updatedCart = await this.recalculateCartTotals(cartId);

    // Log event
    await this.logCartEvent(cartId, 'item_added', {
      productId: input.productId,
      variantId: input.variantId,
      quantity: input.quantity,
      price: input.price,
    });

    return this.formatCartWithItems(updatedCart);
  }

  /**
   * Update cart item quantity
   */
  async updateItemQuantity(
    cartId: string,
    input: UpdateCartItemInput
  ): Promise<CartWithItems> {
    const { itemId, quantity } = input;

    // Validate quantity
    if (quantity < 0 || quantity > MAX_ITEM_QUANTITY) {
      throw new Error(`Quantity must be between 0 and ${MAX_ITEM_QUANTITY}`);
    }

    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true },
    });

    if (!item || item.cartId !== cartId) {
      throw new Error('Cart item not found');
    }

    if (
      item.cart.status !== 'ACTIVE' &&
      item.cart.status !== 'CHECKOUT_INITIATED'
    ) {
      throw new Error('Cannot modify cart in current status');
    }

    if (quantity === 0) {
      // Remove item
      await prisma.cartItem.delete({ where: { id: itemId } });

      await this.logCartEvent(cartId, 'item_removed', {
        productId: item.productId,
        variantId: item.variantId,
      });
    } else {
      // Update quantity
      await prisma.cartItem.update({
        where: { id: itemId },
        data: {
          quantity,
          subtotal: quantity * item.price,
        },
      });

      await this.logCartEvent(cartId, 'item_updated', {
        productId: item.productId,
        variantId: item.variantId,
        oldQuantity: item.quantity,
        newQuantity: quantity,
      });
    }

    // Recalculate totals
    const updatedCart = await this.recalculateCartTotals(cartId);
    return this.formatCartWithItems(updatedCart);
  }

  /**
   * Remove item from cart
   */
  async removeItem(cartId: string, itemId: string): Promise<CartWithItems> {
    return this.updateItemQuantity(cartId, { itemId, quantity: 0 });
  }

  /**
   * Get cart by ID
   */
  async getCartById(cartId: string): Promise<CartWithItems | null> {
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: { items: true },
    });

    if (!cart) {
      return null;
    }

    return this.formatCartWithItems(cart);
  }

  /**
   * Get cart by session ID
   */
  async getCartBySession(sessionId: string): Promise<CartWithItems | null> {
    const cart = await prisma.cart.findFirst({
      where: {
        sessionId,
        status: { in: ['ACTIVE', 'CHECKOUT_INITIATED'] },
      },
      include: { items: true },
      orderBy: { updatedAt: 'desc' },
    });

    if (!cart) {
      return null;
    }

    return this.formatCartWithItems(cart);
  }

  /**
   * Update cart contact information (email, phone, PSID)
   */
  async updateCartContact(
    cartId: string,
    data: {
      email?: string;
      phone?: string;
      messengerPsid?: string;
    }
  ): Promise<CartWithItems> {
    const cart = await prisma.cart.update({
      where: { id: cartId },
      data,
      include: { items: true },
    });

    return this.formatCartWithItems(cart);
  }

  /**
   * Apply discount code to cart
   */
  async applyDiscountCode(
    cartId: string,
    discountCode: string
  ): Promise<CartWithItems> {
    // TODO: Validate discount code against store's discount codes
    // For now, just store the code
    const cart = await prisma.cart.update({
      where: { id: cartId },
      data: { discountCode },
      include: { items: true },
    });

    // Recalculate totals with discount
    const updatedCart = await this.recalculateCartTotals(cartId);
    return this.formatCartWithItems(updatedCart);
  }

  /**
   * Mark checkout as initiated
   */
  async initiateCheckout(
    cartId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<CartWithItems> {
    const cart = await prisma.cart.update({
      where: { id: cartId },
      data: {
        status: 'CHECKOUT_INITIATED',
        checkoutInitiatedAt: new Date(),
        ipAddress,
        userAgent,
      },
      include: { items: true },
    });

    // Log event
    await this.logCartEvent(cartId, 'checkout_initiated', { ipAddress });

    return this.formatCartWithItems(cart);
  }

  /**
   * Mark cart as converted to order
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

    // Log event
    await this.logCartEvent(cartId, 'converted', { orderId });
  }

  /**
   * Merge guest cart into user cart
   */
  async mergeGuestCart(
    guestSessionId: string,
    userId: string
  ): Promise<CartWithItems | null> {
    // Find guest cart
    const guestCart = await prisma.cart.findFirst({
      where: {
        sessionId: guestSessionId,
        userId: null,
        status: { in: ['ACTIVE', 'CHECKOUT_INITIATED'] },
      },
      include: { items: true },
    });

    if (!guestCart || guestCart.items.length === 0) {
      return null;
    }

    // Find or create user cart
    let userCart = await prisma.cart.findFirst({
      where: {
        userId,
        status: { in: ['ACTIVE', 'CHECKOUT_INITIATED'] },
      },
      include: { items: true },
    });

    if (!userCart) {
      // Assign guest cart to user
      const updated = await prisma.cart.update({
        where: { id: guestCart.id },
        data: { userId },
        include: { items: true },
      });
      return this.formatCartWithItems(updated);
    }

    // Merge items from guest cart to user cart
    for (const guestItem of guestCart.items) {
      const existingItem = userCart.items.find(
        (item) =>
          item.productId === guestItem.productId &&
          item.variantId === guestItem.variantId
      );

      if (existingItem) {
        // Update quantity
        const newQuantity = Math.min(
          existingItem.quantity + guestItem.quantity,
          MAX_ITEM_QUANTITY
        );
        await prisma.cartItem.update({
          where: { id: existingItem.id },
          data: {
            quantity: newQuantity,
            subtotal: newQuantity * existingItem.price,
          },
        });
      } else {
        // Move item to user cart
        await prisma.cartItem.update({
          where: { id: guestItem.id },
          data: { cartId: userCart.id },
        });
      }
    }

    // Mark guest cart as merged
    await prisma.cart.update({
      where: { id: guestCart.id },
      data: { status: 'MERGED' },
    });

    // Log merge event
    await this.logCartEvent(guestCart.id, 'merged', {
      mergedIntoCartId: userCart.id,
    });

    // Recalculate user cart totals
    const updatedCart = await this.recalculateCartTotals(userCart.id);
    return this.formatCartWithItems(updatedCart);
  }

  /**
   * Split cart by vendor (for multi-vendor recovery)
   */
  splitCartByVendor(cart: CartWithItems): VendorCartSplit[] {
    const vendorMap = new Map<string, CartItemData[]>();

    for (const item of cart.items) {
      const existing = vendorMap.get(item.storeId) || [];
      existing.push(item);
      vendorMap.set(item.storeId, existing);
    }

    const splits: VendorCartSplit[] = [];

    for (const [storeId, items] of vendorMap) {
      const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
      splits.push({
        storeId,
        items,
        subtotal,
        itemCount: items.length,
      });
    }

    return splits;
  }

  /**
   * Get abandoned carts ready for recovery
   */
  async getAbandonedCartsForRecovery(
    storeId: string,
    limit: number = 50
  ): Promise<CartWithItems[]> {
    const carts = await prisma.cart.findMany({
      where: {
        status: 'ABANDONED',
        // Has contact info for recovery
        OR: [
          { email: { not: null } },
          { messengerPsid: { not: null } },
          { phone: { not: null } },
        ],
        // Has items from this store
        items: {
          some: { storeId },
        },
      },
      include: { items: true },
      orderBy: { abandonedAt: 'asc' },
      take: limit,
    });

    return carts.map((cart) => this.formatCartWithItems(cart));
  }

  /**
   * Recalculate cart totals
   */
  private async recalculateCartTotals(
    cartId: string
  ): Promise<Prisma.CartGetPayload<{ include: { items: true } }>> {
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: { items: true },
    });

    if (!cart) {
      throw new Error('Cart not found');
    }

    const subtotal = cart.items.reduce((sum, item) => sum + item.subtotal, 0);

    // TODO: Calculate tax based on shipping address
    const taxAmount = 0;

    // TODO: Apply discount if code is set
    const discountAmount = 0;

    // Total before shipping
    const totalValue = subtotal + taxAmount - discountAmount;

    return prisma.cart.update({
      where: { id: cartId },
      data: {
        subtotal,
        taxAmount,
        discountAmount,
        totalValue,
      },
      include: { items: true },
    });
  }

  /**
   * Log cart event for analytics
   */
  async logCartEvent(
    cartId: string,
    eventType: CartEventType,
    metadata?: Record<string, unknown>,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      await prisma.abandonedCartEvent.create({
        data: {
          cartId,
          eventType,
          metadata: metadata ? JSON.stringify(metadata) : null,
          ipAddress,
          userAgent,
        },
      });
    } catch (error) {
      // Don't fail the main operation if logging fails
      logger.error('Failed to log cart event', { cartId, eventType, error });
    }
  }

  /**
   * Format cart with items for API response
   */
  private formatCartWithItems(
    cart: Prisma.CartGetPayload<{ include: { items: true } }>
  ): CartWithItems {
    return {
      id: cart.id,
      storeId: cart.storeId,
      userId: cart.userId,
      sessionId: cart.sessionId,
      email: cart.email,
      phone: cart.phone,
      messengerPsid: cart.messengerPsid,
      status: cart.status,
      currency: cart.currency,
      subtotal: cart.subtotal,
      taxAmount: cart.taxAmount,
      discountAmount: cart.discountAmount,
      shippingAmount: cart.shippingAmount,
      totalValue: cart.totalValue,
      discountCode: cart.discountCode,
      source: cart.source,
      itemCount: cart.items.length,
      checkoutInitiatedAt: cart.checkoutInitiatedAt,
      abandonedAt: cart.abandonedAt,
      recoveredAt: cart.recoveredAt,
      convertedAt: cart.convertedAt,
      expiresAt: cart.expiresAt,
      orderId: cart.orderId,
      createdAt: cart.createdAt,
      updatedAt: cart.updatedAt,
      items: cart.items.map((item) => ({
        id: item.id,
        cartId: item.cartId,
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
        subtotal: item.subtotal,
        options: item.options ? JSON.parse(item.options) : null,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
    };
  }

  /**
   * Clean up expired carts
   */
  async cleanupExpiredCarts(): Promise<number> {
    const result = await prisma.cart.updateMany({
      where: {
        status: { in: ['ACTIVE', 'CHECKOUT_INITIATED', 'ABANDONED'] },
        expiresAt: { lt: new Date() },
      },
      data: {
        status: 'EXPIRED',
      },
    });

    logger.info(`Cleaned up ${result.count} expired carts`);
    return result.count;
  }
}

// Export singleton instance
export const cartService = new CartService();
