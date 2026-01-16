// src/app/api/bkash/create/route.ts
// bKash Create Payment API - Initiate payment and get redirect URL
// POST /api/bkash/create

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { bkashService, BkashApiError } from '@/lib/services/bkash.service';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

// Validation schema
const CreatePaymentSchema = z.object({
  storeId: cuidSchema,
  orderId: cuidSchema,
  amount: z.number().positive('Amount must be positive'),
  payerReference: z.string().optional(),
});

/**
 * POST /api/bkash/create
 * Create a bKash payment for an order
 * 
 * This endpoint is public (skipAuth: true) to support guest checkout.
 * Security is ensured by:
 * - Requiring a valid storeId and orderId
 * - Verifying the order exists and belongs to the store
 * - Checking that the order hasn't already been paid
 * - Validating the payment amount matches the order total
 */
export const POST = apiHandler(
  { skipAuth: true },
  async (request: NextRequest) => {
    const body = await request.json();
    const validatedData = CreatePaymentSchema.parse(body);

    // Check if bKash is configured for this store
    const isConfigured = await bkashService.isConfiguredForStore(validatedData.storeId);
    if (!isConfigured) {
      return createErrorResponse(
        `bKash is not configured for this store`,
        503
      );
    }

    // Verify order exists and get details
    const order = await prisma.order.findFirst({
      where: {
        id: validatedData.orderId,
        storeId: validatedData.storeId,
        deletedAt: null,
      },
      select: {
        id: true,
        orderNumber: true,
        totalAmount: true,
        status: true,
        paymentStatus: true,
        customer: {
          select: { phone: true, email: true },
        },
      },
    });

    if (!order) {
      return createErrorResponse('Order not found or access denied', 404);
    }

    // Check if order is already paid
    if (order.paymentStatus === 'PAID') {
      return createErrorResponse('Order is already paid', 400);
    }

    // Verify amount matches order total (with small tolerance for rounding)
    if (Math.abs(validatedData.amount - Number(order.totalAmount)) > 1) {
      return createErrorResponse(
        `Payment amount (${validatedData.amount}) does not match order total (${order.totalAmount})`,
        400
      );
    }

    try {
      // Create bKash payment using store-specific credentials
      const paymentResponse = await bkashService.createPaymentForStore({
        orderId: validatedData.orderId,
        amount: validatedData.amount.toFixed(2), // bKash expects string with 2 decimals
        merchantInvoiceNumber: order.orderNumber,
        payerReference: validatedData.payerReference || order.customer?.phone || order.orderNumber,
      }, validatedData.storeId);

      // Update order with pending payment status
      await prisma.order.update({
        where: { id: validatedData.orderId },
        data: {
          paymentGateway: 'BKASH',
          paymentStatus: 'PENDING',
        },
      });

      return createSuccessResponse({
        success: true,
        paymentID: paymentResponse.paymentID,
        bkashURL: paymentResponse.bkashURL,
        amount: paymentResponse.amount,
        currency: paymentResponse.currency,
        merchantInvoiceNumber: paymentResponse.merchantInvoiceNumber,
        message: 'Payment initiated. Redirect customer to bkashURL to complete payment.',
      });
    } catch (error) {
      console.error('[bKash Create] Error:', error);

      if (error instanceof BkashApiError) {
        return createErrorResponse(
          `bKash API Error: ${error.message} (Code: ${error.statusCode || error.errorCode})`,
          400
        );
      }

      throw error;
    }
  }
);
