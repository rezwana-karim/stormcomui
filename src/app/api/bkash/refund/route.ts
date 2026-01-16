// src/app/api/bkash/refund/route.ts
// bKash Refund API - Process full or partial refund
// POST /api/bkash/refund

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { bkashService, BkashApiError } from '@/lib/services/bkash.service';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

// Validation schema
const RefundPaymentSchema = z.object({
  storeId: cuidSchema,
  orderId: cuidSchema,
  paymentID: z.string().min(1, 'Payment ID is required'),
  trxID: z.string().min(1, 'Transaction ID is required'),
  refundAmount: z.number().positive('Refund amount must be positive'),
  reason: z.string().min(1, 'Refund reason is required').max(255),
  sku: z.string().max(255).optional(),
});

export const POST = apiHandler(
  { permission: 'orders:refund' },
  async (request: NextRequest) => {
    // Check if bKash is configured
    if (!bkashService.isConfigured()) {
      return createErrorResponse('bKash is not configured', 503);
    }

    const body = await request.json();
    const validatedData = RefundPaymentSchema.parse(body);

    // Verify order exists and has bKash payment
    const order = await prisma.order.findFirst({
      where: {
        id: validatedData.orderId,
        storeId: validatedData.storeId,
        paymentGateway: 'BKASH',
        paymentStatus: 'PAID',
        deletedAt: null,
      },
      select: {
        id: true,
        orderNumber: true,
        totalAmount: true,
        refundedAmount: true,
      },
    });

    if (!order) {
      return createErrorResponse(
        'Order not found or not eligible for bKash refund',
        404
      );
    }

    // Calculate remaining refundable amount
    const alreadyRefunded = order.refundedAmount || 0;
    const maxRefundable = Number(order.totalAmount) - alreadyRefunded;

    if (validatedData.refundAmount > maxRefundable) {
      return createErrorResponse(
        `Refund amount exceeds maximum refundable amount (${maxRefundable.toFixed(2)} BDT)`,
        400
      );
    }

    try {
      const refundResponse = await bkashService.refundPayment({
        paymentId: validatedData.paymentID,
        trxId: validatedData.trxID,
        refundAmount: validatedData.refundAmount.toFixed(2),
        reason: validatedData.reason,
        sku: validatedData.sku,
      });

      // Update order with refund info
      const newRefundedAmount = alreadyRefunded + validatedData.refundAmount;
      const isFullRefund = newRefundedAmount >= Number(order.totalAmount);

      await prisma.order.update({
        where: { id: validatedData.orderId },
        data: {
          refundedAmount: newRefundedAmount,
          refundReason: validatedData.reason,
          paymentStatus: isFullRefund ? 'REFUNDED' : 'PAID', // Partial refund stays PAID
          status: isFullRefund ? 'REFUNDED' : undefined,
        },
      });

      return createSuccessResponse({
        success: true,
        originalTrxId: refundResponse.originalTrxId,
        refundTrxId: refundResponse.refundTrxId,
        refundAmount: refundResponse.refundAmount,
        currency: refundResponse.currency,
        completedTime: refundResponse.completedTime,
        totalRefunded: newRefundedAmount,
        remainingRefundable: Number(order.totalAmount) - newRefundedAmount,
        isFullRefund,
        message: 'Refund processed successfully',
      });
    } catch (error) {
      console.error('[bKash Refund] Error:', error);

      if (error instanceof BkashApiError) {
        return createErrorResponse(
          `bKash Refund Error: ${error.message} (Code: ${error.statusCode || error.errorCode})`,
          400
        );
      }

      throw error;
    }
  }
);
