/**
 * Store Settings API
 * 
 * Get and update store general settings.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const getSettingsQuerySchema = z.object({
  storeId: cuidSchema,
});

const settingsSchema = z.object({
  storeName: z.string().min(1).max(100).optional(),
  storeDescription: z.string().max(500).optional(),
  currency: z.string().length(3).optional(), // ISO 4217
  timezone: z.string().optional(),
  language: z.string().length(2).optional(), // ISO 639-1
  taxRate: z.number().min(0).max(100).optional(),
  shippingZones: z.array(z.string()).optional(),
  allowGuestCheckout: z.boolean().optional(),
  requireAccountVerification: z.boolean().optional(),
  enableReviews: z.boolean().optional(),
  enableWishlist: z.boolean().optional(),
  maintenanceMode: z.boolean().optional(),
  seo: z.object({
    metaTitle: z.string().optional(),
    metaDescription: z.string().optional(),
    keywords: z.array(z.string()).optional(),
  }).optional(),
});

/**
 * GET /api/stores/[id]/settings
 * Get store settings
 */
export const GET = apiHandler(
  { permission: 'stores:read' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = getSettingsQuerySchema.parse({ storeId: params.id });

    // Mock settings data - In production, fetch from database
    const settings = {
      storeId,
      storeName: 'Acme Store',
      storeDescription: 'Premium quality products for your everyday needs',
      currency: 'USD',
      timezone: 'America/New_York',
      language: 'en',
      taxRate: 8.5,
      shippingZones: ['US', 'CA', 'MX'],
      allowGuestCheckout: true,
      requireAccountVerification: true,
      enableReviews: true,
      enableWishlist: true,
      maintenanceMode: false,
      seo: {
        metaTitle: 'Acme Store - Quality Products',
        metaDescription: 'Shop the best products at Acme Store',
        keywords: ['ecommerce', 'shopping', 'quality products'],
      },
      updatedAt: new Date().toISOString(),
    };

    return createSuccessResponse({ settings });
  }
);

/**
 * PATCH /api/stores/[id]/settings
 * Update store settings
 */
export const PATCH = apiHandler(
  { permission: 'stores:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = getSettingsQuerySchema.parse({ storeId: params.id });
    const body = await request.json();
    const data = settingsSchema.parse(body);

    // Mock settings update - In production, save to database
    const updatedSettings = {
      storeId,
      ...data,
      updatedAt: new Date().toISOString(),
    };

    console.log('Settings updated (mock):', updatedSettings);

    return createSuccessResponse({ 
      settings: updatedSettings, 
      message: 'Settings updated successfully' 
    });
  }
);
