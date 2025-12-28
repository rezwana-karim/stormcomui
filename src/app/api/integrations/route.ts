/**
 * Integrations API
 * 
 * GET /api/integrations - List available integrations
 * POST /api/integrations - Connect new integration
 * 
 * @module api/integrations
 */

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

const connectIntegrationSchema = z.object({
  type: z.enum(['stripe', 'paypal', 'mailchimp', 'google_analytics', 'facebook_pixel', 'shippo']),
  credentials: z.record(z.string(), z.string()),
  settings: z.record(z.string(), z.unknown()).optional(),
});

// Base integrations (non-Facebook)
const baseIntegrations = [
  {
    id: 'int_stripe',
    type: 'stripe',
    name: 'Stripe',
    description: 'Accept payments with Stripe',
    icon: '💳',
    connected: false,
    status: 'available',
  },
  {
    id: 'int_mailchimp',
    type: 'mailchimp',
    name: 'Mailchimp',
    description: 'Email marketing automation',
    icon: '📧',
    connected: false,
    status: 'available',
  },
  {
    id: 'int_paypal',
    type: 'paypal',
    name: 'PayPal',
    description: 'Accept PayPal payments',
    icon: '🅿️',
    connected: false,
    status: 'available',
  },
  {
    id: 'int_google_analytics',
    type: 'google_analytics',
    name: 'Google Analytics',
    description: 'Track website analytics',
    icon: '📊',
    connected: false,
    status: 'available',
  },
  {
    id: 'int_facebook_pixel',
    type: 'facebook_pixel',
    name: 'Facebook Pixel',
    description: 'Track conversions and remarketing',
    icon: '📘',
    connected: false,
    status: 'available',
  },
  {
    id: 'int_shippo',
    type: 'shippo',
    name: 'Shippo',
    description: 'Shipping label generation',
    icon: '📦',
    connected: false,
    status: 'available',
  },
];

/**
 * GET /api/integrations
 * List available integrations including real Facebook Shop status
 */
export const GET = apiHandler(
  { permission: 'integrations:read' },
  async (request: NextRequest) => {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const connected = searchParams.get('connected');
    const organizationId = searchParams.get('organizationId');

    // Start with base integrations
    const integrations = [...baseIntegrations];

    // Check for real Facebook Shop integration
    let facebookShopConnected = false;
    let facebookIntegration = null;

    if (session?.user?.id) {
      try {
        // Find user's store and its Facebook integration
        const membership = await prisma.membership.findFirst({
          where: {
            userId: session.user.id,
            ...(organizationId ? { organizationId } : {}),
          },
          include: {
            organization: {
              include: {
                store: {
                  include: {
                    facebookIntegration: true,
                  },
                },
              },
            },
          },
        });

        if (membership?.organization?.store?.facebookIntegration) {
          facebookIntegration = membership.organization.store.facebookIntegration;
          facebookShopConnected = facebookIntegration.isActive && !!facebookIntegration.pageId;
        }
      } catch (error) {
        console.error('Error checking Facebook integration:', error);
      }
    }

    // Add Facebook Shop integration with real status
    integrations.push({
      id: facebookIntegration?.id || 'int_facebook_shop',
      type: 'facebook_shop',
      name: 'Facebook Shop',
      description: 'Sell products on Facebook and Instagram',
      icon: '📘',
      connected: facebookShopConnected,
      status: facebookShopConnected ? 'active' : 'available',
      ...(facebookShopConnected && facebookIntegration ? {
        connectedAt: facebookIntegration.createdAt?.toISOString(),
        lastSync: facebookIntegration.lastSyncAt?.toISOString(),
        pageName: facebookIntegration.pageName,
      } : {}),
    });

    // Filter by connection status if requested
    let filteredIntegrations = integrations;
    if (connected === 'true') {
      filteredIntegrations = integrations.filter((i) => i.connected);
    } else if (connected === 'false') {
      filteredIntegrations = integrations.filter((i) => !i.connected);
    }

    return createSuccessResponse({
      data: filteredIntegrations,
      integrations: filteredIntegrations, // Also provide as 'integrations' for compatibility
      meta: {
        total: filteredIntegrations.length,
        connected: integrations.filter((i) => i.connected).length,
      },
    });
  }
);

/**
 * POST /api/integrations
 * Connect new integration
 */
export const POST = apiHandler(
  { permission: 'integrations:create' },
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
