/**
 * Store Domain Verification API
 * 
 * Endpoint to verify custom domain DNS configuration with Vercel.
 * 
 * POST /api/stores/[id]/domain/verify - Verify custom domain
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import prisma from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const storeIdSchema = z.object({
  storeId: cuidSchema,
});

// Environment variables for Vercel API
const VERCEL_API_TOKEN = process.env.VERCEL_API_TOKEN;
const VERCEL_PROJECT_ID = process.env.VERCEL_PROJECT_ID;
const VERCEL_TEAM_ID = process.env.VERCEL_TEAM_ID;

/**
 * POST /api/stores/[id]/domain/verify
 * Trigger domain verification with Vercel
 */
export const POST = apiHandler(
  { permission: 'stores:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = storeIdSchema.parse({ storeId: params.id });

    const store = await prisma.Store.findUnique({
      where: { id: storeId },
      select: { id: true, customDomain: true },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    if (!store.customDomain) {
      return createErrorResponse('No custom domain configured', 400);
    }

    // Check if Vercel API is configured
    if (!VERCEL_API_TOKEN || !VERCEL_PROJECT_ID) {
      return createErrorResponse(
        'Domain verification is not configured. Please contact support.',
        500
      );
    }

    try {
      const teamQuery = VERCEL_TEAM_ID ? `?teamId=${VERCEL_TEAM_ID}` : '';
      
      // Trigger verification
      const response = await fetch(
        `https://api.vercel.com/v9/projects/${VERCEL_PROJECT_ID}/domains/${store.customDomain}/verify${teamQuery}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${VERCEL_API_TOKEN}` },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        // Check for specific error codes
        if (data.error?.code === 'verification_failed') {
          return createSuccessResponse({
            data: {
              verified: false,
              message: 'Domain verification failed. Please ensure DNS records are configured correctly.',
              verification: data.verification,
            },
          });
        }
        
        return createErrorResponse(
          data.error?.message || 'Verification request failed',
          response.status
        );
      }

      return createSuccessResponse({
        data: {
          verified: data.verified ?? false,
          verification: data.verification,
          message: data.verified
            ? 'Domain verified successfully! SSL certificate will be issued shortly.'
            : 'Domain not yet verified. DNS propagation can take up to 48 hours.',
        },
      });
    } catch (err) {
      console.error('[domain/verify] Vercel API error:', err);
      return createErrorResponse('Failed to verify domain. Please try again later.', 500);
    }
  }
);
