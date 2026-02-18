import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/store/[slug]/orders/[orderId]
 * Fetch a specific order by ID for the storefront
 * Used by the checkout success page to display order details
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string; orderId: string }> }
) {
  try {
    const { slug, orderId } = await context.params;

    // Find the store
    const store = await prisma.store.findFirst({
      where: { 
        slug,
      },
      select: { 
        id: true,
        name: true,
        currency: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: "Store not found" },
        { status: 404 }
      );
    }

    // Fetch the order with related data
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        storeId: store.id,
      },
      include: {
        // Items
        items: {
          select: {
            id: true,
            productName: true,
            quantity: true,
            price: true,
            productId: true,
            variantId: true,
          },
        },
        // Payment attempts (latest successful one)
        paymentAttempts: {
          where: {
            status: "SUCCEEDED",
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    // Extract payment details from metadata if available
    const paymentAttempt = order.paymentAttempts[0];
    let paymentDetails = null;
    
    if (paymentAttempt?.metadata) {
      const metadata = paymentAttempt.metadata as Record<string, unknown>;
      paymentDetails = {
        gatewayTransactionId: paymentAttempt.sslcommerzTransactionId,
        cardType: metadata.card_type as string | undefined,
        cardBrand: metadata.card_brand as string | undefined,
        lastFour: metadata.card_no ? String(metadata.card_no).slice(-4) : undefined,
        bankTransactionId: metadata.bank_tran_id as string | undefined,
      };
    }

    // Parse shipping address from JSON
    let shippingAddressData = null;
    if (order.shippingAddress) {
      try {
        const parsed = JSON.parse(order.shippingAddress);
        shippingAddressData = {
          name: parsed.name || order.customerName,
          address: parsed.address || parsed.street,
          city: parsed.city,
          state: parsed.state,
          postalCode: parsed.postalCode || parsed.zip,
          country: parsed.country,
          phone: parsed.phone || order.customerPhone,
        };
      } catch {
        // If not valid JSON, use as-is
        shippingAddressData = {
          name: order.customerName,
          address: order.shippingAddress,
          city: null,
          state: null,
          postalCode: null,
          country: null,
          phone: order.customerPhone,
        };
      }
    }

    // Format response
    const response = {
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        total: order.totalAmount,
        subtotal: order.subtotal,
        taxAmount: order.taxAmount,
        shippingCost: order.shippingAmount,
        discountAmount: order.discountAmount,
        currency: store.currency || "BDT",
        createdAt: order.createdAt.toISOString(),
        customerEmail: order.customerEmail,
        shippingAddress: shippingAddressData,
        items: order.items.map((item: { id: string; productName: string; quantity: number; price: number; productId: string | null; variantId: string | null }) => ({
          id: item.id,
          name: item.productName,
          quantity: item.quantity,
          price: item.price,
          productId: item.productId,
          variantId: item.variantId,
        })),
        paymentAttempt: paymentDetails,
      },
      store: {
        name: store.name,
        currency: store.currency,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error fetching order:", error);
    return NextResponse.json(
      { error: "Failed to fetch order" },
      { status: 500 }
    );
  }
}
