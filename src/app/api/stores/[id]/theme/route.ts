/**
 * Store Theme API
 *
 * Get and update store theme settings.
 * This is a simplified API for theme-only settings.
 * For full storefront customization, use /api/stores/[id]/storefront
 *
 * @deprecated This route exposes a subset of theme fields and has no active
 *   client callers. Prefer the full storefront config API instead.
 *   Scheduled for removal in a future version.
 */

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { 
  parseStorefrontConfig, 
  stringifyStorefrontConfig,
} from '@/lib/storefront/defaults';
import { getThemeTemplate } from '@/lib/storefront/theme-templates';
import type { ThemeTemplateId } from '@/lib/storefront/types';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const getThemeQuerySchema = z.object({
  storeId: cuidSchema,
});

const themeSchema = z.object({
  templateId: z.enum([
    'modern', 'classic', 'bold', 'elegant', 'minimal', 'boutique',
    'food', 'fashion', 'electronics', 'wellness',
    'furniture', 'sports', 'beauty', 'bookshop', 'ecommerce',
    // v2 category-led
    'electronics-neo', 'fashion-editorial', 'beauty-luxe',
    'food-fresh', 'furniture-scandi', 'wellness-calm',
    // v3 industry themes
    'sustainable-earth', 'luxury-noir', 'kids-playful',
    'pets-friendly', 'automotive-bold', 'artisan-craft',
    // v4 prebuilt with dark palettes
    'dapper-divine', 'aura-style',
  ]).optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  fontFamily: z.enum(['inter', 'roboto', 'poppins', 'playfair', 'montserrat', 'geist']).optional(),
  layout: z.enum(['full-width', 'boxed', 'centered']).optional(),
  borderRadius: z.enum(['none', 'sm', 'md', 'lg', 'xl']).optional(),
});

/**
 * Check if user has permission to manage store
 */
async function checkStorePermission(userId: string, storeId: string): Promise<boolean> {
  // Check if user is owner or admin via organization membership
  const orgMembership = await prisma.membership.findFirst({
    where: {
      userId,
      role: { in: ['OWNER', 'ADMIN'] },
      organization: {
        store: { id: storeId }
      }
    },
  });
  
  if (orgMembership) return true;
  
  // Check if user is store admin or content manager
  const storeStaff = await prisma.storeStaff.findFirst({
    where: {
      userId,
      storeId,
      isActive: true,
      role: { in: ['STORE_ADMIN', 'CONTENT_MANAGER'] },
    },
  });
  
  return !!storeStaff;
}

/**
 * GET /api/stores/[id]/theme
 * Get store theme settings
 */
export const GET = apiHandler(
  { permission: 'stores:read' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = getThemeQuerySchema.parse({ storeId: params.id });
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const hasPermission = await checkStorePermission(session.user.id, storeId);
    if (!hasPermission) {
      return createErrorResponse('Forbidden', 403);
    }

    // Get store with storefront config
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        storefrontConfig: true,
        updatedAt: true,
      },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    // Parse config to get theme
    const config = parseStorefrontConfig(store.storefrontConfig, store.name);

    // Return simplified theme object
    const theme = {
      storeId,
      templateId: config.theme.templateId,
      primaryColor: config.theme.colors.primary,
      secondaryColor: config.theme.colors.secondary,
      accentColor: config.theme.colors.accent,
      fontFamily: config.theme.typography.fontFamily,
      headingFontFamily: config.theme.typography.headingFontFamily ?? config.theme.typography.fontFamily,
      baseFontSize: config.theme.typography.baseFontSize,
      headingScale: config.theme.typography.headingScale,
      layout: config.theme.layout,
      borderRadius: config.theme.borderRadius,
      customCSS: config.theme.customCSS ?? '',
      updatedAt: store.updatedAt.toISOString(),
    };

    const response = createSuccessResponse({ theme });
    response.headers.set('Deprecation', 'true');
    response.headers.set('Link', '</api/stores/' + storeId + '/storefront>; rel="successor-version"');
    return response;
  }
);

/**
 * PATCH /api/stores/[id]/theme
 * Update store theme settings
 */
export const PATCH = apiHandler(
  { permission: 'stores:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = getThemeQuerySchema.parse({ storeId: params.id });
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const hasPermission = await checkStorePermission(session.user.id, storeId);
    if (!hasPermission) {
      return createErrorResponse('Forbidden', 403);
    }

    // Get current store config
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        storefrontConfig: true,
      },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    const body = await request.json();
    const data = themeSchema.parse(body);

    // Parse current config
    const currentConfig = parseStorefrontConfig(store.storefrontConfig, store.name);

    // If templateId is provided, apply the template defaults
    if (data.templateId) {
      const template = getThemeTemplate(data.templateId as ThemeTemplateId);
      currentConfig.theme = {
        ...template.theme,
        customCSS: currentConfig.theme.customCSS,
      };
    }

    // Apply individual overrides
    if (data.primaryColor) {
      currentConfig.theme.colors.primary = data.primaryColor;
    }
    if (data.secondaryColor) {
      currentConfig.theme.colors.secondary = data.secondaryColor;
    }
    if (data.accentColor) {
      currentConfig.theme.colors.accent = data.accentColor;
    }
    if (data.fontFamily) {
      currentConfig.theme.typography.fontFamily = data.fontFamily;
    }
    if (data.layout) {
      currentConfig.theme.layout = data.layout;
    }
    if (data.borderRadius) {
      currentConfig.theme.borderRadius = data.borderRadius;
    }

    // Save updated config
    await prisma.store.update({
      where: { id: storeId },
      data: {
        storefrontConfig: stringifyStorefrontConfig(currentConfig),
      },
    });

    const updatedTheme = {
      storeId,
      templateId: currentConfig.theme.templateId,
      primaryColor: currentConfig.theme.colors.primary,
      secondaryColor: currentConfig.theme.colors.secondary,
      accentColor: currentConfig.theme.colors.accent,
      fontFamily: currentConfig.theme.typography.fontFamily,
      headingFontFamily: currentConfig.theme.typography.headingFontFamily ?? currentConfig.theme.typography.fontFamily,
      baseFontSize: currentConfig.theme.typography.baseFontSize,
      headingScale: currentConfig.theme.typography.headingScale,
      layout: currentConfig.theme.layout,
      borderRadius: currentConfig.theme.borderRadius,
      customCSS: currentConfig.theme.customCSS ?? '',
      updatedAt: new Date().toISOString(),
    };

    const response = createSuccessResponse({ 
      theme: updatedTheme, 
      message: 'Theme updated successfully' 
    });
    response.headers.set('Deprecation', 'true');
    response.headers.set('Link', '</api/stores/' + storeId + '/storefront>; rel="successor-version"');
    return response;
  }
);
