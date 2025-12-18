/**
 * Webhook Detail API
 * 
 * GET /api/webhooks/[id] - Get webhook details
 * PATCH /api/webhooks/[id] - Update webhook
 * DELETE /api/webhooks/[id] - Delete webhook
 * 
 * @module api/webhooks/[id]
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const getWebhookQuerySchema = z.object({
  webhookId: cuidSchema,
});

const updateWebhookSchema = z.object({
  url: z.string().url().optional(),
  events: z.array(z.string()).min(1).optional(),
  active: z.boolean().optional(),
});

export const GET = apiHandler(
  { permission: 'webhooks:read' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { webhookId } = getWebhookQuerySchema.parse({ webhookId: params.id });

    // Mock webhook data
    const webhook = {
      id: webhookId,
      url: 'https://example.com/webhooks/orders',
      events: ['order.created', 'order.updated'],
      secret: 'whsec_***************',
      active: true,
      createdAt: '2024-11-20T10:00:00Z',
      deliveries: [
        {
          id: 'del_1',
          event: 'order.created',
          status: 'success',
          responseCode: 200,
          attemptedAt: '2024-11-23T08:30:00Z',
        },
      ],
    };

    return createSuccessResponse({ data: webhook });
  }
);

export const PATCH = apiHandler(
  { permission: 'webhooks:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { webhookId } = getWebhookQuerySchema.parse({ webhookId: params.id });
    
    const body = await request.json();
    const data = updateWebhookSchema.parse(body);

    const webhook = {
      id: webhookId,
      ...data,
      updatedAt: new Date().toISOString(),
    };

    return createSuccessResponse({
      message: 'Webhook updated',
      data: webhook,
    });
  }
);

export const DELETE = apiHandler(
  { permission: 'webhooks:delete' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { webhookId } = getWebhookQuerySchema.parse({ webhookId: params.id });

    return createSuccessResponse({
      message: 'Webhook deleted',
      data: { id: webhookId },
    });
  }
);
