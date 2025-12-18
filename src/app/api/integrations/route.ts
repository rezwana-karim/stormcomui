/**
 * Integrations API
 * 
 * GET /api/integrations - List available integrations
 * POST /api/integrations - Connect new integration
 * 
 * @module api/integrations
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

const connectIntegrationSchema = z.object({
  type: z.enum(['stripe', 'paypal', 'mailchimp', 'google_analytics', 'facebook_pixel', 'shippo']),
  credentials: z.record(z.string(), z.string()),
  settings: z.record(z.string(), z.unknown()).optional(),
});

// Mock integrations
const mockIntegrations = [
  {
    id: 'int_1',
    type: 'stripe',
    name: 'Stripe',
    description: 'Accept payments with Stripe',
    connected: true,
    connectedAt: '2024-11-15T10:00:00Z',
    status: 'active',
  },
  {
    id: 'int_2',
    type: 'mailchimp',
    name: 'Mailchimp',
    description: 'Email marketing automation',
    connected: false,
    status: 'available',
  },
  {
    id: 'int_3',
    type: 'google_analytics',
    name: 'Google Analytics',
    description: 'Track website analytics',
    connected: true,
    connectedAt: '2024-11-18T14:30:00Z',
    status: 'active',
  },
];

/**
 * GET /api/integrations
 * List available integrations
 */
export const GET = apiHandler(
  { permission: 'admin:integrations:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const connected = searchParams.get('connected');

    let integrations = mockIntegrations;
    if (connected === 'true') {
      integrations = integrations.filter((i) => i.connected);
    } else if (connected === 'false') {
      integrations = integrations.filter((i) => !i.connected);
    }

    return createSuccessResponse({
      data: integrations,
      meta: {
        total: integrations.length,
        connected: mockIntegrations.filter((i) => i.connected).length,
      },
    });
  }
);

/**
 * POST /api/integrations
 * Connect new integration
 */
export const POST = apiHandler(
  { permission: 'admin:integrations:create' },
  async (request: NextRequest) => {
    const body = await request.json();
    const { type, settings } = connectIntegrationSchema.parse(body);

    const integration = {
      id: `int_${Date.now()}`,
      type,
      name: type.charAt(0).toUpperCase() + type.slice(1),
      connected: true,
      connectedAt: new Date().toISOString(),
      status: 'active',
      settings: settings || {},
    };

    return createSuccessResponse({
      message: 'Integration connected',
      data: integration,
    }, 201);
  }
);
