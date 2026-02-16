/**
 * Storefront Invoice PDF Generation API Route  
 * GET /api/store/:slug/orders/:orderId/invoice
 * 
 * @description Public endpoint for customers to download invoices after checkout
 * @access Public (no authentication required, validates order belongs to store)
 * 
 * Security: Only allows invoice download for orders from the specific store
 */

import { NextResponse } from "next/server";
import { renderToBuffer } from '@react-pdf/renderer';
import { OrderService } from '@/lib/services/order.service';
import { InvoiceTemplate } from '@/components/invoices/invoice-template';
import React from 'react';
import { prisma } from '@/lib/prisma'; // FIX: Named import, not default

type RouteContext = {
  params: Promise<{ slug: string; orderId: string }>;
};

export async function GET(
  request: Request,
  context: RouteContext
) {
  try {
    const params = await context.params;
    const { slug, orderId } = params;

    // Get store by slug
    const store = await prisma.store.findUnique({
      where: { slug },
      select: { id: true, name: true }
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    // Verify order exists and belongs to this store
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        storeId: store.id
      },
      select: { id: true }
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found or does not belong to this store' },
        { status: 404 }
      );
    }

    // Get invoice data using OrderService
    const orderService = OrderService.getInstance();
    const invoiceData = await orderService.getInvoiceData(orderId, store.id);

    if (!invoiceData) {
      return NextResponse.json(
        { error: 'Unable to generate invoice' },
        { status: 500 }
      );
    }

    // Generate PDF
    const invoiceElement = React.createElement(InvoiceTemplate, { data: invoiceData });
    const pdfBuffer = await renderToBuffer(invoiceElement as unknown as React.ReactElement<Record<string, unknown>>);
    
    // Convert Buffer to Uint8Array
    const pdfUint8Array = new Uint8Array(pdfBuffer);

    const filename = `invoice-${invoiceData.orderNumber}-${new Date().toISOString().split('T')[0]}.pdf`;

    return new NextResponse(pdfUint8Array, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': pdfUint8Array.length.toString(),
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });

  } catch (error) {
    console.error('Storefront invoice generation error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to generate invoice',
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}
