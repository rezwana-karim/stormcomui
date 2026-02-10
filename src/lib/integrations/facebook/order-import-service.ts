/**
 * Facebook Order Import Service
 * 
 * Handles importing orders from Facebook/Instagram Shopping into StormCom.
 */

import { prisma } from '@/lib/prisma';
import { FacebookGraphAPIClient } from './graph-api-client';
import { decrypt } from './encryption';
import { createId } from '@paralleldrive/cuid2';

/**
 * Facebook order data structure
 */
export interface FacebookOrderData {
  id: string;
  buyer_details: {
    name: string;
    email?: string;
    phone?: string;
  };
  channel: 'facebook' | 'instagram' | 'facebook_marketplace';
  created_time: string;
  items: Array<{
    id: string;
    product_id: string;
    retailer_id: string;
    quantity: number;
    price_per_unit: number;
    tax_details?: {
      estimated_tax: number;
    };
  }>;
  ship_by_date?: string;
  order_status: {
    state: string; // CREATED, IN_PROGRESS, COMPLETED, CANCELLED
  };
  selected_shipping_option?: {
    name: string;
    price: number;
  };
  shipping_address?: {
    street1: string;
    street2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };
}

/**
 * Order import result
 */
export interface OrderImportResult {
  success: boolean;
  facebookOrderId: string;
  stormcomOrderId?: string;
  error?: string;
  skipped?: boolean;
  reason?: string;
}

/**
 * Order import service
 */
export class OrderImportService {
  private client: FacebookGraphAPIClient;
  private integrationId: string;
  private storeId: string;

  constructor(integrationId: string, storeId: string, pageAccessToken: string) {
    this.integrationId = integrationId;
    this.storeId = storeId;
    this.client = new FacebookGraphAPIClient({ 
      accessToken: pageAccessToken,
      appSecret: process.env.FACEBOOK_APP_SECRET 
    });
  }

  /**
   * Import a single order from Facebook
   */
  async importOrder(facebookOrderId: string): Promise<OrderImportResult> {
    try {
      // Check if order already imported (deduplication)
      const existingMapping = await prisma.facebookOrder.findUnique({
        where: {
          integrationId_facebookOrderId: {
            integrationId: this.integrationId,
            facebookOrderId,
          },
        },
      });

      if (existingMapping) {
        return {
          success: true,
          facebookOrderId,
          stormcomOrderId: existingMapping.orderId || undefined,
          skipped: true,
          reason: 'Order already imported',
        };
      }

      // Fetch order details from Facebook
      const orderData = await this.client.get<FacebookOrderData>(
        `/${facebookOrderId}`,
        {
          fields: 'id,buyer_details,channel,created_time,items,ship_by_date,order_status,selected_shipping_option,shipping_address',
        }
      );

      // Find or create customer
      const customer = await this.findOrCreateCustomer(orderData.buyer_details);

      // Calculate totals
      const subtotal = orderData.items.reduce(
        (sum, item) => sum + item.price_per_unit * item.quantity,
        0
      );
      const tax = orderData.items.reduce(
        (sum, item) => sum + (item.tax_details?.estimated_tax || 0),
        0
      );
      const shipping = orderData.selected_shipping_option?.price || 0;
      const total = subtotal + tax + shipping;

      // Create order in StormCom
      const order = await prisma.Order.create({
        data: {
          storeId: this.storeId,
          customerId: customer.id,
          orderNumber: `FB-${facebookOrderId}`,
          status: this.mapOrderStatus(orderData.order_status.state),
          subtotal: subtotal / 100,
          taxAmount: tax / 100,
          shippingAmount: shipping / 100,
          totalAmount: total / 100,
          paymentStatus: 'PAID',
          paymentMethod: null,
          shippingAddress: orderData.shipping_address
            ? JSON.stringify(orderData.shipping_address)
            : null,
          customerNote: `Imported from Facebook ${orderData.channel}`,
          items: {
            create: await this.mapOrderItems(orderData.items),
          },
        },
      });

      // Create Facebook order mapping
      await prisma.facebookOrder.create({
        data: {
          integrationId: this.integrationId,
          facebookOrderId,
          orderId: order.id,
          channel: orderData.channel,
          orderStatus: orderData.order_status.state,
          paymentStatus: 'PAID',
          orderData: JSON.stringify(orderData),
          importStatus: 'imported',
          importedAt: new Date(),
        },
      });

      // Reserve inventory for order items
      await this.reserveInventory(order.id, orderData.items);

      return {
        success: true,
        facebookOrderId,
        stormcomOrderId: order.id,
      };
    } catch (error: unknown) {
      console.error(`Failed to import order ${facebookOrderId}:`, error);

      const errorMessage = error instanceof Error ? error.message : 'Import failed';

      // Log import error
      await prisma.facebookOrder.upsert({
        where: {
          integrationId_facebookOrderId: {
            integrationId: this.integrationId,
            facebookOrderId,
          },
        },
        create: {
          integrationId: this.integrationId,
          facebookOrderId,
          orderId: null,
          channel: 'facebook',
          orderStatus: 'CREATED',
          orderData: JSON.stringify({}),
          importStatus: 'error',
          importError: errorMessage,
        },
        update: {
          importStatus: 'error',
          importError: errorMessage,
        },
      });

      return {
        success: false,
        facebookOrderId,
        error: errorMessage,
      };
    }
  }

  /**
   * Find or create customer from buyer details
   */
  private async findOrCreateCustomer(buyerDetails: FacebookOrderData['buyer_details']) {
    // Try to find existing customer by email
    if (buyerDetails.email) {
      const existing = await prisma.Customer.findFirst({
        where: {
          storeId: this.storeId,
          email: buyerDetails.email,
        },
      });

      if (existing) {
        return existing;
      }
    }

    // Create new customer
    const nameParts = buyerDetails.name.split(' ');
    const firstName = nameParts[0] || 'Unknown';
    const lastName = nameParts.slice(1).join(' ') || 'Customer';
    
    return prisma.Customer.create({
      data: {
        id: createId(),
        storeId: this.storeId,
        firstName,
        lastName,
        email: buyerDetails.email || `facebook-${Date.now()}@placeholder.com`,
        phone: buyerDetails.phone || null,
      },
    });
  }

  /**
   * Map Facebook order items to StormCom format
   */
  private async mapOrderItems(items: FacebookOrderData['items']) {
    const orderItems = [];

    for (const item of items) {
      // Find product by retailer_id (SKU)
      const product = await prisma.Product.findFirst({
        where: {
          storeId: this.storeId,
          OR: [{ sku: item.retailer_id }, { id: item.retailer_id }],
        },
      });

      if (!product) {
        console.warn(`Product not found for retailer_id: ${item.retailer_id}`);
        continue;
      }

      orderItems.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        quantity: item.quantity,
        price: item.price_per_unit / 100,
        subtotal: (item.price_per_unit * item.quantity) / 100,
        totalAmount: (item.price_per_unit * item.quantity) / 100,
      });
    }

    return orderItems;
  }

  /**
   * Map Facebook order status to StormCom status
   */
  private mapOrderStatus(facebookStatus: string): 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELED' | 'REFUNDED' {
    const statusMap: Record<string, 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELED' | 'REFUNDED'> = {
      CREATED: 'PENDING',
      IN_PROGRESS: 'PROCESSING',
      SHIPPED: 'SHIPPED',
      COMPLETED: 'DELIVERED',
      CANCELLED: 'CANCELED',
      REFUNDED: 'REFUNDED',
    };

    return statusMap[facebookStatus] || 'PENDING';
  }

  /**
   * Reserve inventory for order items
   */
  private async reserveInventory(orderId: string, items: FacebookOrderData['items']) {
    for (const item of items) {
      const product = await prisma.Product.findFirst({
        where: {
          storeId: this.storeId,
          OR: [{ sku: item.retailer_id }, { id: item.retailer_id }],
        },
      });

      if (product && product.inventoryQty !== null) {
        // Decrement stock
        await prisma.Product.update({
          where: { id: product.id },
          data: {
            inventoryQty: Math.max(0, product.inventoryQty - item.quantity),
          },
        });
      }
    }
  }

  /**
   * Update order status from Facebook
   */
  async updateOrderStatus(facebookOrderId: string): Promise<boolean> {
    try {
      const mapping = await prisma.facebookOrder.findUnique({
        where: {
          integrationId_facebookOrderId: {
            integrationId: this.integrationId,
            facebookOrderId,
          },
        },
      });

      if (!mapping || !mapping.orderId) {
        return false;
      }

      // Fetch current status from Facebook
      const orderData = await this.client.get<{ order_status: { state: string } }>(
        `/${facebookOrderId}`,
        { fields: 'order_status' }
      );

      const newStatus = this.mapOrderStatus(orderData.order_status.state);

      // Update StormCom order
      await prisma.Order.update({
        where: { id: mapping.orderId },
        data: { status: newStatus },
      });

      // Update Facebook order mapping
      await prisma.facebookOrder.update({
        where: { id: mapping.id },
        data: { orderStatus: orderData.order_status.state },
      });

      return true;
    } catch (error) {
      console.error(`Failed to update order status for ${facebookOrderId}:`, error);
      return false;
    }
  }
}

/**
 * Get order import service for a store
 */
export async function getOrderImportService(
  storeId: string
): Promise<OrderImportService | null> {
  const integration = await prisma.facebookIntegration.findUnique({
    where: { storeId },
  });

  if (!integration || !integration.isActive) {
    return null;
  }

  if (!integration.orderImportEnabled) {
    return null;
  }

  const pageAccessToken = decrypt(integration.accessToken);

  return new OrderImportService(integration.id, storeId, pageAccessToken);
}

