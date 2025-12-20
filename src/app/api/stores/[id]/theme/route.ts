/**
 * Store Theme API
 * 
 * Get and update store theme settings.
 * This is a simplified API for theme-only settings.
 * For full storefront customization, use /api/stores/[id]/storefront
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { 
  parseStorefrontConfig, 
  stringifyStorefrontConfig,
} from '@/lib/storefront/defaults';
import { getThemeTemplate } from '@/lib/storefront/theme-templates';
import type { ThemeTemplateId } from '@/lib/storefront/types';

const themeSchema = z.object({
  templateId: z.enum(['modern', 'classic', 'bold', 'elegant']).optional(),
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
  // Check if user is owner via organization membership
  const ownerMembership = await prisma.membership.findFirst({
    where: {
      userId,
      role: 'OWNER',
      organization: {
        store: { id: storeId }
      }
    },
  });
  
  if (ownerMembership) return true;
  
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
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const hasPermission = await checkStorePermission(session.user.id, params.id);
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Get store with storefront config
    const store = await prisma.store.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        storefrontConfig: true,
        updatedAt: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    // Parse config to get theme
    const config = parseStorefrontConfig(store.storefrontConfig, store.name);

    // Return simplified theme object
    const theme = {
      storeId: params.id,
      templateId: config.theme.templateId,
      primaryColor: config.theme.colors.primary,
      secondaryColor: config.theme.colors.secondary,
      accentColor: config.theme.colors.accent,
      fontFamily: config.theme.typography.fontFamily,
      layout: config.theme.layout,
      borderRadius: config.theme.borderRadius,
      updatedAt: store.updatedAt.toISOString(),
    };

    return NextResponse.json({ theme }, { status: 200 });
  } catch (error) {
    console.error('Get theme error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to get theme' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/stores/[id]/theme
 * Update store theme settings
 */
export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const hasPermission = await checkStorePermission(session.user.id, params.id);
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Get current store config
    const store = await prisma.store.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        storefrontConfig: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const validation = themeSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const data = validation.data;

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
      where: { id: params.id },
      data: {
        storefrontConfig: stringifyStorefrontConfig(currentConfig),
      },
    });

    const updatedTheme = {
      storeId: params.id,
      templateId: currentConfig.theme.templateId,
      primaryColor: currentConfig.theme.colors.primary,
      secondaryColor: currentConfig.theme.colors.secondary,
      accentColor: currentConfig.theme.colors.accent,
      fontFamily: currentConfig.theme.typography.fontFamily,
      layout: currentConfig.theme.layout,
      borderRadius: currentConfig.theme.borderRadius,
      updatedAt: new Date().toISOString(),
      updatedBy: session.user.id,
    };

    return NextResponse.json({ theme: updatedTheme, message: 'Theme updated successfully' }, { status: 200 });
  } catch (error) {
    console.error('Update theme error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to update theme' },
      { status: 500 }
    );
  }
}
