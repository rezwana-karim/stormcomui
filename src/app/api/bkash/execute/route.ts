// src/app/api/bkash/execute/route.ts
// bKash Execute Payment API - Finalize payment after customer verification
// POST /api/bkash/execute

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { bkashService, BkashApiError } from '@/lib/services/bkash.service';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';

// Validation schema
const ExecutePaymentSchema = z.object({
  paymentID: z.string().min(1, 'Payment ID is required'),
});

export const POST = apiHandler(
  { permission: 'checkout:payment' },
  async (request: NextRequest) => {
    // Check if bKash is configured
    if (!bkashService.isConfigured()) {
      return createErrorResponse('bKash is not configured', 503);
    }

    const body = await request.json();
    const validatedData = ExecutePaymentSchema.parse(body);

    try {
      const executeResponse = await bkashService.executePayment(validatedData.paymentID);

      if (executeResponse.transactionStatus === 'Completed') {
        return createSuccessResponse({
          success: true,
          paymentID: executeResponse.paymentID,
          trxID: executeResponse.trxID,
          amount: executeResponse.amount,
          currency: executeResponse.currency,
          customerMsisdn: executeResponse.customerMsisdn,
          paymentExecuteTime: executeResponse.paymentExecuteTime,
          transactionStatus: executeResponse.transactionStatus,
          message: 'Payment completed successfully',
        });
      } else {
        return createErrorResponse(
          `Payment execution failed. Status: ${executeResponse.transactionStatus}`,
          400
        );
      }
    } catch (error) {
      console.error('[bKash Execute] Error:', error);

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
