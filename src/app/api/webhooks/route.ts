/**
 * Webhooks API
 * 
 * GET /api/webhooks - List webhooks
 * POST /api/webhooks - Create webhook
 * 
 * @module api/webhooks
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

const createWebhookSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string()).min(1),
  secret: z.string().optional(),
  active: z.boolean().default(true),
});

// Mock webhooks (in production, use database)
const mockWebhooks = [
  {
    id: 'wh_1',
    url: 'https://example.com/webhooks/orders',
    events: ['order.created', 'order.updated', 'order.completed'],
    secret: 'whsec_***************',
    active: true,
    createdAt: '2024-11-20T10:00:00Z',
    lastTriggered: '2024-11-23T08:30:00Z',
  },
];

export const GET = apiHandler(
  { permission: 'webhooks:read' },
  async () => {
    return createSuccessResponse({
      data: mockWebhooks,
      meta: {
        total: mockWebhooks.length,
      },
    });
  }
);

export const POST = apiHandler(
  { permission: 'webhooks:create' },
  async (request: NextRequest) => {
    const body = await request.json();
    const data = createWebhookSchema.parse(body);

    const webhook = {
      id: `wh_${Date.now()}`,
      ...data,
      secret: data.secret || `whsec_${Math.random().toString(36).substring(2)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return createSuccessResponse(
      {
        message: 'Webhook created',
        data: webhook,
      },
      201
    );
  }
);

