/**
 * Store Storefront Configuration API
 * 
 * Get and update storefront customization settings.
 * Provides full configuration management for store appearance.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { 
  parseStorefrontConfig, 
  stringifyStorefrontConfig,
  getDefaultStorefrontConfig,
} from '@/lib/storefront/defaults';
import {
  storefrontConfigSchema,
  storefrontConfigPartialSchema,
} from '@/lib/storefront/validation';
import type { StorefrontConfig } from '@/lib/storefront/types';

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
  
  // Check if user is store admin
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
 * GET /api/stores/[id]/storefront
 * Get storefront configuration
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
        { error: 'Forbidden: You do not have permission to manage this store' },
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
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    // Parse and return config
    const config = parseStorefrontConfig(store.storefrontConfig, store.name);

    return NextResponse.json({ 
      storefront: config,
      storeId: store.id,
      storeName: store.name,
    }, { status: 200 });
  } catch (error) {
    console.error('Get storefront config error:', error);
    return NextResponse.json(
      { error: 'Failed to get storefront configuration' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/stores/[id]/storefront
 * Update storefront configuration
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
        { error: 'Forbidden: You do not have permission to manage this store' },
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
    const validation = storefrontConfigPartialSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    // Get current config and merge with updates
    const currentConfig = parseStorefrontConfig(store.storefrontConfig, store.name);
    const updatedConfig: StorefrontConfig = {
      ...currentConfig,
      ...validation.data,
      version: currentConfig.version,
      theme: validation.data.theme ? {
        ...currentConfig.theme,
        ...validation.data.theme,
        colors: {
          ...currentConfig.theme.colors,
          ...validation.data.theme.colors,
        },
        typography: {
          ...currentConfig.theme.typography,
          ...validation.data.theme.typography,
        },
      } : currentConfig.theme,
      hero: validation.data.hero ? {
        ...currentConfig.hero,
        ...validation.data.hero,
      } : currentConfig.hero,
      featuredProducts: validation.data.featuredProducts ? {
        ...currentConfig.featuredProducts,
        ...validation.data.featuredProducts,
        columns: {
          ...currentConfig.featuredProducts.columns,
          ...validation.data.featuredProducts.columns,
        },
      } : currentConfig.featuredProducts,
      categories: validation.data.categories ? {
        ...currentConfig.categories,
        ...validation.data.categories,
      } : currentConfig.categories,
      discountBanners: validation.data.discountBanners ?? currentConfig.discountBanners,
      trustBadges: validation.data.trustBadges ? {
        ...currentConfig.trustBadges,
        ...validation.data.trustBadges,
      } : currentConfig.trustBadges,
      footer: validation.data.footer ? {
        ...currentConfig.footer,
        ...validation.data.footer,
        socialLinks: {
          ...currentConfig.footer.socialLinks,
          ...validation.data.footer.socialLinks,
        },
      } : currentConfig.footer,
      // New sections
      newsletter: validation.data.newsletter ? {
        ...currentConfig.newsletter,
        ...validation.data.newsletter,
      } : currentConfig.newsletter,
      testimonials: validation.data.testimonials ? {
        ...currentConfig.testimonials,
        ...validation.data.testimonials,
        testimonials: validation.data.testimonials.testimonials ?? currentConfig.testimonials?.testimonials ?? [],
      } : currentConfig.testimonials,
      brands: validation.data.brands ? {
        ...currentConfig.brands,
        ...validation.data.brands,
        brands: validation.data.brands.brands ?? currentConfig.brands?.brands ?? [],
      } : currentConfig.brands,
      content: validation.data.content ? {
        enabled: validation.data.content.enabled ?? currentConfig.content?.enabled ?? false,
        title: validation.data.content.title ?? currentConfig.content?.title,
        subtitle: validation.data.content.subtitle ?? currentConfig.content?.subtitle,
        blocks: validation.data.content.blocks ?? currentConfig.content?.blocks ?? [],
        backgroundColor: validation.data.content.backgroundColor ?? currentConfig.content?.backgroundColor,
        padding: validation.data.content.padding ?? currentConfig.content?.padding ?? 'md',
        maxWidth: validation.data.content.maxWidth ?? currentConfig.content?.maxWidth ?? '6xl',
      } : currentConfig.content,
    };

    // Save to database
    await prisma.store.update({
      where: { id: params.id },
      data: {
        storefrontConfig: stringifyStorefrontConfig(updatedConfig),
      },
    });

    return NextResponse.json({ 
      storefront: updatedConfig,
      message: 'Storefront configuration updated successfully',
    }, { status: 200 });
  } catch (error) {
    console.error('Update storefront config error:', error);
    return NextResponse.json(
      { error: 'Failed to update storefront configuration' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/stores/[id]/storefront
 * Replace entire storefront configuration
 */
export async function PUT(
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
        { error: 'Forbidden: You do not have permission to manage this store' },
        { status: 403 }
      );
    }

    // Get store
    const store = await prisma.store.findUnique({
      where: { id: params.id },
      select: { id: true, name: true },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    
    // Check if this is a reset request
    if (body.reset === true) {
      const defaultConfig = getDefaultStorefrontConfig(store.name);
      await prisma.store.update({
        where: { id: params.id },
        data: {
          storefrontConfig: stringifyStorefrontConfig(defaultConfig),
        },
      });

      return NextResponse.json({ 
        storefront: defaultConfig,
        message: 'Storefront configuration reset to defaults',
      }, { status: 200 });
    }

    // Validate full config
    const validation = storefrontConfigSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    // Get defaults and merge
    const defaultConfig = getDefaultStorefrontConfig(store.name);
    const newConfig: StorefrontConfig = {
      ...defaultConfig,
      ...validation.data,
      version: 1,
      theme: {
        ...defaultConfig.theme,
        ...validation.data.theme,
        colors: {
          ...defaultConfig.theme.colors,
          ...validation.data.theme?.colors,
        },
        typography: {
          ...defaultConfig.theme.typography,
          ...validation.data.theme?.typography,
        },
      },
      hero: {
        ...defaultConfig.hero,
        ...validation.data.hero,
      },
      featuredProducts: {
        ...defaultConfig.featuredProducts,
        ...validation.data.featuredProducts,
        columns: {
          ...defaultConfig.featuredProducts.columns,
          ...validation.data.featuredProducts?.columns,
        },
      },
      categories: {
        ...defaultConfig.categories,
        ...validation.data.categories,
      },
      discountBanners: validation.data.discountBanners ?? defaultConfig.discountBanners,
      trustBadges: {
        ...defaultConfig.trustBadges,
        ...validation.data.trustBadges,
        badges: validation.data.trustBadges?.badges ?? defaultConfig.trustBadges.badges,
      },
      footer: {
        ...defaultConfig.footer,
        ...validation.data.footer,
        socialLinks: {
          ...defaultConfig.footer.socialLinks,
          ...validation.data.footer?.socialLinks,
        },
        customLinkGroups: validation.data.footer?.customLinkGroups ?? defaultConfig.footer.customLinkGroups,
      },
      // New sections
      newsletter: validation.data.newsletter ? {
        ...defaultConfig.newsletter,
        ...validation.data.newsletter,
      } : defaultConfig.newsletter,
      testimonials: validation.data.testimonials ? {
        ...defaultConfig.testimonials,
        ...validation.data.testimonials,
        testimonials: validation.data.testimonials.testimonials ?? defaultConfig.testimonials?.testimonials ?? [],
      } : defaultConfig.testimonials,
      brands: validation.data.brands ? {
        ...defaultConfig.brands,
        ...validation.data.brands,
        brands: validation.data.brands.brands ?? defaultConfig.brands?.brands ?? [],
      } : defaultConfig.brands,
      content: validation.data.content ? {
        enabled: validation.data.content.enabled ?? defaultConfig.content?.enabled ?? false,
        title: validation.data.content.title ?? defaultConfig.content?.title,
        subtitle: validation.data.content.subtitle ?? defaultConfig.content?.subtitle,
        blocks: validation.data.content.blocks ?? defaultConfig.content?.blocks ?? [],
        backgroundColor: validation.data.content.backgroundColor ?? defaultConfig.content?.backgroundColor,
        padding: validation.data.content.padding ?? defaultConfig.content?.padding ?? 'md',
        maxWidth: validation.data.content.maxWidth ?? defaultConfig.content?.maxWidth ?? '6xl',
      } : defaultConfig.content,
    };

    // Save to database
    await prisma.store.update({
      where: { id: params.id },
      data: {
        storefrontConfig: stringifyStorefrontConfig(newConfig),
      },
    });

    return NextResponse.json({ 
      storefront: newConfig,
      message: 'Storefront configuration replaced successfully',
    }, { status: 200 });
  } catch (error) {
    console.error('Replace storefront config error:', error);
    return NextResponse.json(
      { error: 'Failed to replace storefront configuration' },
      { status: 500 }
    );
  }
}
