/**
 * Invoice PDF Generation API Route
 * GET /api/orders/:id/invoice
 * 
 * @description Generates and returns a PDF invoice for a specific order
 * @access Store Admin, Super Admin
 * 
 * Uses @react-pdf/renderer for production-grade PDF generation
 */

import { NextResponse } from "next/server";
import { renderToBuffer } from '@react-pdf/renderer';
import { apiHandler } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { OrderService } from '@/lib/services/order.service';
import { InvoiceTemplate } from '@/components/invoices/invoice-template';
import { z } from 'zod';
import React from 'react';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const GET = apiHandler(
  { permission: 'orders:read' },
  async (request, context) => {
    const params = await (context as RouteContext).params;
    const { id: orderId } = z.object({ id: cuidSchema }).parse(params);

    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    if (!storeId) {
      throw new Error('storeId is required');
    }

    // Get invoice data
    const orderService = OrderService.getInstance();
    const invoiceData = await orderService.getInvoiceData(orderId, storeId);

    if (!invoiceData) {
      throw new Error('Order not found or access denied');
    }

    // Generate PDF using InvoiceTemplate
    const invoiceElement = React.createElement(InvoiceTemplate, { data: invoiceData });
    const pdfBuffer = await renderToBuffer(invoiceElement as React.ReactElement);

    // Return PDF with proper headers
    const filename = `invoice-${invoiceData.orderNumber}-${new Date().toISOString().split('T')[0]}.pdf`;
    
    // Convert Buffer to Uint8Array for NextResponse compatibility
    const pdfUint8Array = new Uint8Array(pdfBuffer);

    return new NextResponse(pdfUint8Array, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': pdfUint8Array.length.toString(),
        'Cache-Control': 'private, max-age=0, must-revalidate',
      },
    });
  }
);


