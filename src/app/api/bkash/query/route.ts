// src/app/api/bkash/query/route.ts
// bKash Query Payment API - Check payment status
// POST /api/bkash/query

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { bkashService, BkashApiError } from '@/lib/services/bkash.service';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';

// Validation schema
const QueryPaymentSchema = z.object({
  paymentID: z.string().min(1, 'Payment ID is required'),
});

export const POST = apiHandler(
  { permission: 'payments:read' },
  async (request: NextRequest) => {
    // Check if bKash is configured
    if (!bkashService.isConfigured()) {
      return createErrorResponse('bKash is not configured', 503);
    }

    const body = await request.json();
    const validatedData = QueryPaymentSchema.parse(body);

    try {
      const queryResponse = await bkashService.queryPayment(validatedData.paymentID);

      return createSuccessResponse({
        success: true,
        paymentID: queryResponse.paymentID,
        transactionStatus: queryResponse.transactionStatus,
        amount: queryResponse.amount,
        currency: queryResponse.currency,
        trxID: queryResponse.trxID,
        payerReference: queryResponse.payerReference,
        paymentCreateTime: queryResponse.paymentCreateTime,
        paymentExecuteTime: queryResponse.paymentExecuteTime,
        userVerificationStatus: queryResponse.userVerificationStatus,
        merchantInvoice: queryResponse.merchantInvoice,
      });
    } catch (error) {
      console.error('[bKash Query] Error:', error);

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
