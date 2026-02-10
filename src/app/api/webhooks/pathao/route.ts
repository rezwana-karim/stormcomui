// src/app/api/webhooks/pathao/route.ts
// Pathao webhook handler for order status updates

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { OrderStatus, ShippingStatus } from '@prisma/client';

/**
 * Pathao webhook handler
 * Receives status updates from Pathao and updates order accordingly
 * 
 * Webhook events:
 * - Pickup_Requested: Pickup has been requested
 * - Pickup_Successful: Item picked up from merchant
 * - On_The_Way: Out for delivery
 * - Delivered: Successfully delivered
 * - Delivery_Failed: Delivery attempt failed
 * - Returned: Item returned to merchant
 */
export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    console.log('Pathao webhook received:', payload);

    const { consignment_id, order_status, delivery_time, failure_reason } = payload;

    if (!consignment_id || !order_status) {
      return NextResponse.json(
        { error: 'Missing required fields: consignment_id and order_status' },
        { status: 400 }
      );
    }

    // Find order by tracking number
    const order = await prisma.Order.findFirst({
      where: { trackingNumber: consignment_id },
      include: {
        customer: true,
        store: true,
      },
    });

    if (!order) {
      console.warn(`Order not found for consignment ${consignment_id}`);
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // Map Pathao status to our shipping status
    let newShippingStatus: ShippingStatus = order.shippingStatus;
    let newOrderStatus: OrderStatus = order.status;
    let deliveredAt: Date | undefined = undefined;

    switch (order_status) {
      case 'Pickup_Requested':
        newShippingStatus = ShippingStatus.PROCESSING;
        break;

      case 'Pickup_Successful':
        newShippingStatus = ShippingStatus.SHIPPED;
        newOrderStatus = OrderStatus.SHIPPED;
        break;

      case 'On_The_Way':
      case 'In_Transit':
        newShippingStatus = ShippingStatus.IN_TRANSIT;
        newOrderStatus = OrderStatus.SHIPPED;
        break;

      case 'Out_For_Delivery':
        newShippingStatus = ShippingStatus.OUT_FOR_DELIVERY;
        newOrderStatus = OrderStatus.SHIPPED;
        break;

      case 'Delivered':
        newShippingStatus = ShippingStatus.DELIVERED;
        newOrderStatus = OrderStatus.DELIVERED;
        deliveredAt = delivery_time ? new Date(delivery_time) : new Date();
        break;

      case 'Delivery_Failed':
        newShippingStatus = ShippingStatus.FAILED;
        // Store failure reason in admin notes
        break;

      case 'Returned':
      case 'Return_Completed':
        newShippingStatus = ShippingStatus.RETURNED;
        // TODO: Restore inventory for returned items
        break;

      case 'Cancelled':
        newShippingStatus = ShippingStatus.CANCELLED;
        newOrderStatus = OrderStatus.CANCELED;
        break;

      default:
        const safeOrderStatusForLog = String(order_status).replace(/[\r\n]/g, ' ');
        console.warn(`Unknown Pathao status: ${safeOrderStatusForLog}`);
        break;
    }

    // Update order
    const updatedOrder = await prisma.Order.update({
      where: { id: order.id },
      data: {
        shippingStatus: newShippingStatus,
        status: newOrderStatus,
        deliveredAt: deliveredAt,
        adminNote: failure_reason
          ? `${order.adminNote || ''}\nPathao Failure: ${failure_reason}`.trim()
          : order.adminNote,
      },
    });

    console.log(
      `Order ${order.orderNumber} updated: ${order.shippingStatus} → ${newShippingStatus}`
    );

    // TODO: Send email notification to customer
    // await sendOrderStatusEmail({
    //   to: order.customerEmail || order.customer?.email,
    //   orderId: order.id,
    //   orderNumber: order.orderNumber,
    //   status: newShippingStatus,
    //   trackingUrl: order.trackingUrl || `https://pathao.com/track/${consignment_id}`,
    // });

    return NextResponse.json({
      success: true,
      message: 'Webhook processed successfully',
      order: {
        id: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        status: updatedOrder.status,
        shippingStatus: updatedOrder.shippingStatus,
      },
    });
  } catch (error: unknown) {
    console.error('Pathao webhook processing error:', error);
    return NextResponse.json(
      {
        error: 'Webhook processing failed',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

