/**
 * Integration Detail API
 * 
 * GET /api/integrations/[id] - Get integration details
 * PATCH /api/integrations/[id] - Update integration settings
 * DELETE /api/integrations/[id] - Disconnect integration
 * 
 * @module api/integrations/[id]
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import prisma from '@/lib/prisma';

const updateIntegrationSchema = z.object({
  settings: z.record(z.string(), z.unknown()),
  active: z.boolean().optional(),
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

const paramsSchema = z.object({
  id: cuidSchema,
});

/**
 * GET /api/integrations/[id]
 * Get integration details
 */
export const GET = apiHandler(
  { permission: 'integrations:read' },
  async (request: NextRequest, context) => {
    const props = context as RouteContext;
    const params = await props.params;
    const { id } = paramsSchema.parse({ id: params.id });

    // Mock integration details
    const integration = {
      id,
      type: 'stripe',
      name: 'Stripe',
      description: 'Accept payments with Stripe',
      connected: true,
      connectedAt: '2024-11-15T10:00:00Z',
      status: 'active',
      settings: {
        publishableKey: 'pk_test_***************',
        webhookSecret: 'whsec_***************',
        currency: 'USD',
      },
      stats: {
        transactionsProcessed: 142,
        totalVolume: 15420.50,
        lastUsed: '2024-11-23T09:15:00Z',
      },
    };

    return createSuccessResponse({ data: integration });
  }
);

/**
 * PATCH /api/integrations/[id]
 * Update integration settings
 */
export const PATCH = apiHandler(
  { permission: 'integrations:update' },
  async (request: NextRequest, context) => {
    const props = context as RouteContext;
    const params = await props.params;
    const { id } = paramsSchema.parse({ id: params.id });

    const body = await request.json();
    const { settings, active } = updateIntegrationSchema.parse(body);

    const integration = {
      id,
      settings,
      active,
      updatedAt: new Date().toISOString(),
    };

    return createSuccessResponse({
      message: 'Integration updated',
      data: integration,
    });
  }
);

/**
 * DELETE /api/integrations/[id]
 * Disconnect integration
 */
export const DELETE = apiHandler(
  { permission: 'integrations:delete' },
  async (request: NextRequest, context) => {
    const props = context as RouteContext;
    const params = await props.params;
    const { id } = paramsSchema.parse({ id: params.id });

    // Check if this is a real Facebook integration (CUID format)
    // CUIDs start with 'c' and are 25 characters long
    if (id.startsWith('c') && id.length === 25) {
      try {
        // Try to find and delete the Facebook integration
        const facebookIntegration = await prisma.facebookIntegration.findUnique({
          where: { id },
        });

        if (facebookIntegration) {
          await prisma.facebookIntegration.delete({
            where: { id },
          });

          return createSuccessResponse({
            message: 'Facebook Shop integration disconnected',
            data: { id, type: 'facebook_shop' },
          });
        }
      } catch (error) {
        console.error('Error deleting Facebook integration:', error);
        return createErrorResponse('Failed to disconnect integration', 500);
      }
    }

    // For mock integrations, just return success
    return createSuccessResponse({
      message: 'Integration disconnected',
      data: { id },
    });
  }
);
