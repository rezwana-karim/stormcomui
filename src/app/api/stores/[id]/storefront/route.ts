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
import { z } from 'zod';
import { 
  parseStorefrontConfig, 
  stringifyStorefrontConfig,
  getDefaultStorefrontConfig,
  HEX_COLOR_REGEX,
} from '@/lib/storefront/defaults';
import type { StorefrontConfig } from '@/lib/storefront/types';

// Shared hex color validation
const hexColorSchema = z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color format');

// Validation schema for storefront config updates
const ctaButtonSchema = z.object({
  text: z.string().min(1).max(100),
  link: z.string().min(1).max(500),
  variant: z.enum(['primary', 'secondary', 'outline']),
}).optional();

const heroSectionSchema = z.object({
  enabled: z.boolean(),
  style: z.enum(['gradient', 'image', 'minimal', 'split', 'video']),
  layout: z.enum(['default', 'split-left', 'split-right']).optional(),
  title: z.string().max(200),
  subtitle: z.string().max(500).optional(),
  backgroundImage: z.string().url().optional(),
  backgroundGradient: z.string().max(200).optional(),
  overlayOpacity: z.number().min(0).max(100),
  primaryCTA: ctaButtonSchema,
  secondaryCTA: ctaButtonSchema,
  alignment: z.enum(['left', 'center', 'right']),
  minHeight: z.enum(['sm', 'md', 'lg', 'xl']),
  // Enhanced hero options
  videoUrl: z.string().url().optional(),
  enableParallax: z.boolean().optional(),
  enableTypingEffect: z.boolean().optional(),
  typingTexts: z.array(z.string().max(200)).max(5).optional(),
  splitImage: z.string().url().optional(),
});

const trustBadgeSchema = z.object({
  id: z.string(),
  enabled: z.boolean(),
  icon: z.enum(['truck', 'shield', 'star', 'clock', 'heart', 'check', 'refresh', 'award']),
  title: z.string().max(100),
  description: z.string().max(200),
});

const discountBannerSchema = z.object({
  id: z.string(),
  enabled: z.boolean(),
  text: z.string().max(200),
  link: z.string().max(500).optional(),
  backgroundColor: hexColorSchema,
  textColor: hexColorSchema,
  position: z.enum(['top', 'bottom']),
  dismissible: z.boolean(),
  expiresAt: z.string().optional(),
});

// Valid section IDs for ordering
const sectionIdSchema = z.enum([
  'hero', 'trustBadges', 'categories', 'featuredProducts',
  'testimonials', 'brands', 'newsletter', 'discountBanners', 'content',
]);

// Color scheme for theme presets
const _colorSchemeSchema = z.object({
  id: z.string().max(50),
  name: z.string().max(50),
  colors: z.object({
    background: hexColorSchema,
    foreground: hexColorSchema,
    primary: hexColorSchema,
    secondary: hexColorSchema,
    accent: hexColorSchema,
    muted: hexColorSchema,
  }),
});

const storefrontConfigSchema = z.object({
  version: z.number().optional(),
  sectionOrder: z.array(sectionIdSchema).max(20).optional(),
  theme: z.object({
    templateId: z.enum(['modern', 'classic', 'bold', 'elegant', 'minimal', 'boutique']),
    colors: z.object({
      primary: hexColorSchema,
      secondary: hexColorSchema,
      accent: hexColorSchema,
      background: hexColorSchema,
      foreground: hexColorSchema,
      muted: hexColorSchema,
    }),
    typography: z.object({
      fontFamily: z.enum(['inter', 'roboto', 'poppins', 'playfair', 'montserrat', 'geist']),
      headingFontFamily: z.enum(['inter', 'roboto', 'poppins', 'playfair', 'montserrat', 'geist']).optional(),
      baseFontSize: z.number().min(12).max(20),
      headingScale: z.number().min(1).max(2),
    }),
    layout: z.enum(['full-width', 'boxed', 'centered']),
    borderRadius: z.enum(['none', 'sm', 'md', 'lg', 'xl']),
    customCSS: z.string().max(10000).optional(),
  }).optional(),
  hero: heroSectionSchema.optional(),
  featuredProducts: z.object({
    enabled: z.boolean(),
    title: z.string().max(100),
    subtitle: z.string().max(200).optional(),
    showViewAll: z.boolean(),
    productsCount: z.number().min(4).max(24),
    cardStyle: z.enum(['standard', 'overlay', 'minimal', 'detailed']),
    columns: z.object({
      mobile: z.number().min(1).max(2),
      tablet: z.number().min(2).max(4),
      desktop: z.number().min(3).max(6),
    }),
  }).optional(),
  categories: z.object({
    enabled: z.boolean(),
    title: z.string().max(100),
    subtitle: z.string().max(200).optional(),
    showViewAll: z.boolean(),
    maxCategories: z.number().min(4).max(12),
    displayStyle: z.enum(['grid', 'carousel']),
  }).optional(),
  discountBanners: z.array(discountBannerSchema).max(5).optional(),
  trustBadges: z.object({
    enabled: z.boolean(),
    badges: z.array(trustBadgeSchema).max(6),
  }).optional(),
  footer: z.object({
    showDescription: z.boolean(),
    showContact: z.boolean(),
    showSocialLinks: z.boolean(),
    socialLinks: z.object({
      facebook: z.string().url().optional(),
      twitter: z.string().url().optional(),
      instagram: z.string().url().optional(),
      youtube: z.string().url().optional(),
      linkedin: z.string().url().optional(),
    }).optional(),
    customLinkGroups: z.array(z.object({
      id: z.string(),
      title: z.string().max(50),
      links: z.array(z.object({
        id: z.string(),
        text: z.string().max(50),
        url: z.string().max(500),
      })).max(10),
    })).max(4).optional(),
    copyrightText: z.string().max(200).optional(),
    showPoweredBy: z.boolean(),
  }).optional(),
  // New sections
  newsletter: z.object({
    enabled: z.boolean(),
    title: z.string().max(100),
    subtitle: z.string().max(200).optional(),
    placeholder: z.string().max(50),
    buttonText: z.string().max(30),
    successMessage: z.string().max(100),
    backgroundColor: z.string().optional(),
    showIcon: z.boolean().optional(),
  }).optional(),
  testimonials: z.object({
    enabled: z.boolean(),
    title: z.string().max(100),
    subtitle: z.string().max(200).optional(),
    testimonials: z.array(z.object({
      id: z.string(),
      name: z.string().max(100),
      role: z.string().max(100).optional(),
      company: z.string().max(100).optional(),
      avatar: z.string().url().optional(),
      content: z.string().max(500),
      rating: z.number().min(1).max(5),
    })).max(10),
    displayStyle: z.enum(['carousel', 'grid']),
    autoplay: z.boolean().optional(),
  }).optional(),
  brands: z.object({
    enabled: z.boolean(),
    title: z.string().max(100).optional(),
    subtitle: z.string().max(200).optional(),
    brands: z.array(z.object({
      id: z.string(),
      name: z.string().max(100),
      logoUrl: z.string().url(),
      websiteUrl: z.string().url().optional(),
    })).max(20),
    grayscale: z.boolean().optional(),
    autoplay: z.boolean().optional(),
  }).optional(),
  // Content section with blocks
  content: z.object({
    enabled: z.boolean(),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(500).optional(),
    blocks: z.array(z.discriminatedUnion('type', [
      // Text block
      z.object({
        id: z.string(),
        type: z.literal('text'),
        enabled: z.boolean(),
        order: z.number(),
        content: z.string().max(10000),
        alignment: z.enum(['left', 'center', 'right']),
        fontSize: z.enum(['sm', 'base', 'lg', 'xl']),
      }),
      // Image block
      z.object({
        id: z.string(),
        type: z.literal('image'),
        enabled: z.boolean(),
        order: z.number(),
        imageUrl: z.string().max(2000),
        altText: z.string().max(200),
        caption: z.string().max(200).optional(),
        link: z.string().max(500).optional(),
        aspectRatio: z.enum(['16:9', '4:3', '1:1', 'auto']),
      }),
      // Image with text block
      z.object({
        id: z.string(),
        type: z.literal('image-with-text'),
        enabled: z.boolean(),
        order: z.number(),
        imageUrl: z.string().max(2000),
        altText: z.string().max(200),
        imagePosition: z.enum(['left', 'right']),
        title: z.string().max(200),
        content: z.string().max(2000),
        ctaText: z.string().max(50).optional(),
        ctaLink: z.string().max(500).optional(),
      }),
      // Video block
      z.object({
        id: z.string(),
        type: z.literal('video'),
        enabled: z.boolean(),
        order: z.number(),
        videoUrl: z.string().max(500),
        title: z.string().max(200).optional(),
        aspectRatio: z.enum(['16:9', '4:3', '1:1']),
        autoplay: z.boolean().optional(),
      }),
      // CTA Button block
      z.object({
        id: z.string(),
        type: z.literal('cta-button'),
        enabled: z.boolean(),
        order: z.number(),
        text: z.string().max(100),
        link: z.string().max(500),
        variant: z.enum(['primary', 'secondary', 'outline']),
        alignment: z.enum(['left', 'center', 'right']),
        size: z.enum(['sm', 'md', 'lg']),
      }),
      // Spacer block
      z.object({
        id: z.string(),
        type: z.literal('spacer'),
        enabled: z.boolean(),
        order: z.number(),
        height: z.number().min(0).max(500),
      }),
      // Divider block
      z.object({
        id: z.string(),
        type: z.literal('divider'),
        enabled: z.boolean(),
        order: z.number(),
        style: z.enum(['solid', 'dashed', 'dotted']),
        thickness: z.number().min(1).max(10),
        color: hexColorSchema.optional(),
      }),
      // Feature grid block
      z.object({
        id: z.string(),
        type: z.literal('feature-grid'),
        enabled: z.boolean(),
        order: z.number(),
        columns: z.union([z.literal(2), z.literal(3), z.literal(4)]),
        features: z.array(z.object({
          id: z.string(),
          icon: z.enum(['truck', 'shield', 'star', 'clock', 'heart', 'check', 'refresh', 'award']),
          title: z.string().max(100),
          description: z.string().max(200),
        })).max(12),
      }),
      // Icon list block
      z.object({
        id: z.string(),
        type: z.literal('icon-list'),
        enabled: z.boolean(),
        order: z.number(),
        items: z.array(z.object({
          id: z.string(),
          icon: z.enum(['truck', 'shield', 'star', 'clock', 'heart', 'check', 'refresh', 'award']),
          text: z.string().max(200),
        })).max(20),
      }),
    ])).max(50),
    backgroundColor: hexColorSchema.optional(),
    padding: z.enum(['none', 'sm', 'md', 'lg']).optional(),
    maxWidth: z.enum(['full', 'xl', '2xl', '4xl', '6xl']).optional(),
  }).optional(),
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
    const validation = storefrontConfigSchema.partial().safeParse(body);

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
