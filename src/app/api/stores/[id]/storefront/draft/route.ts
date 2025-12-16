/**
 * Storefront Draft API
 * 
 * Manage draft configurations for preview/publish workflow.
 * Allows saving in-progress changes without affecting live storefront.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { 
  parseStorefrontConfig, 
  stringifyStorefrontConfig,
  HEX_COLOR_REGEX,
} from '@/lib/storefront/defaults';

// Reuse validation schema from main storefront route
const hexColorSchema = z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color format');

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

const footerLinkSchema = z.object({
  id: z.string(),
  text: z.string().max(200),
  url: z.string().max(500),
});

const footerLinkGroupSchema = z.object({
  id: z.string(),
  title: z.string().max(100),
  links: z.array(footerLinkSchema).max(10),
});

const footerConfigSchema = z.object({
  showDescription: z.boolean(),
  showContact: z.boolean(),
  showSocialLinks: z.boolean(),
  socialLinks: z.object({
    facebook: z.string().max(500).optional(),
    twitter: z.string().max(500).optional(),
    instagram: z.string().max(500).optional(),
    youtube: z.string().max(500).optional(),
    linkedin: z.string().max(500).optional(),
  }).optional(),
  customLinkGroups: z.array(footerLinkGroupSchema).max(5),
  copyrightText: z.string().max(200).optional(),
  showPoweredBy: z.boolean(),
}).optional();

const featuredProductsColumnsSchema = z.object({
  mobile: z.number().min(1).max(3),
  tablet: z.number().min(2).max(4),
  desktop: z.number().min(2).max(6),
});

const storefrontConfigSchema = z.object({
  version: z.number().optional(),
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
    columns: z.union([
      featuredProductsColumnsSchema,
      z.object({
        mobile: z.number().min(1).max(3).optional(),
        tablet: z.number().min(2).max(4).optional(),
        desktop: z.number().min(2).max(6).optional(),
      }),
    ]).optional(),
  }).optional(),
  categories: z.object({
    enabled: z.boolean(),
    title: z.string().max(100),
    subtitle: z.string().max(200).optional(),
    showViewAll: z.boolean(),
    maxCategories: z.number().min(4).max(12).optional(),
    displayStyle: z.enum(['grid', 'carousel']),
    columns: z.number().min(2).max(6).optional(),
  }).optional(),
  discountBanners: z.union([
    z.array(discountBannerSchema).max(5),
    z.object({
      enabled: z.boolean().optional(),
      banners: z.array(discountBannerSchema).max(3),
    }),
  ]).optional(),
  trustBadges: z.object({
    enabled: z.boolean(),
    badges: z.array(trustBadgeSchema).max(8),
    animation: z.enum(['none', 'fade', 'slide', 'scale']).optional(),
  }).optional(),
  newsletter: z.object({
    enabled: z.boolean(),
    title: z.string().max(100),
    subtitle: z.string().max(300).optional(),
    placeholder: z.string().max(100),
    buttonText: z.string().max(50),
    successMessage: z.string().max(200),
    showIcon: z.boolean().optional(),
    showIncentive: z.boolean().optional(),
    incentiveText: z.string().max(200).optional(),
    backgroundColor: hexColorSchema.optional(),
    textColor: hexColorSchema.optional(),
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
    })).max(20),
    displayStyle: z.enum(['carousel', 'grid']),
    autoplay: z.boolean().optional(),
    showRating: z.boolean().optional(),
    showAuthorPhoto: z.boolean().optional(),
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
  brandLogos: z.object({
    enabled: z.boolean(),
    title: z.string().max(100).optional(),
    logos: z.array(z.object({
      id: z.string(),
      name: z.string().max(100),
      image: z.string().url(),
      link: z.string().url().optional(),
    })).max(20),
    grayscale: z.boolean().optional(),
    autoplay: z.boolean().optional(),
  }).optional(),
  footer: footerConfigSchema,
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
 * Check and enforce rate limiting
 */
async function checkRateLimit(
  userId: string, 
  endpoint: string, 
  maxRequests: number = 100, 
  windowMs: number = 60000
): Promise<boolean> {
  const now = new Date();
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  
  // Try to get or create rate limit record
  const rateLimit = await prisma.rateLimit.upsert({
    where: {
      identifier_endpoint_windowStart: {
        identifier: userId,
        endpoint,
        windowStart,
      },
    },
    create: {
      identifier: userId,
      endpoint,
      windowStart,
      requestCount: 1,
    },
    update: {
      requestCount: { increment: 1 },
      lastRequest: now,
    },
  });
  
  // Check if limit exceeded
  if (rateLimit.requestCount > maxRequests) {
    return false;
  }
  
  return true;
}

/**
 * Create audit log entry
 */
async function createAuditLog(
  userId: string,
  storeId: string,
  action: string,
  entityId: string,
  changes?: string
) {
  await prisma.auditLog.create({
    data: {
      userId,
      storeId,
      action,
      entityType: 'StorefrontDraft',
      entityId,
      endpoint: '/api/stores/[id]/storefront/draft',
      method: 'POST',
      ipAddress: '127.0.0.1', // TODO: Get from request headers
      changes,
    },
  });
}

/**
 * GET /api/stores/[id]/storefront/draft
 * Get latest draft configuration (or published config if no draft exists)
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
    
    const storeId = params.id;
    
    // Verify store exists
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });
    
    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }
    
    // Check permission
    const hasPermission = await checkStorePermission(session.user.id, storeId);
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to access this store' },
        { status: 403 }
      );
    }
    
    // Get latest draft (if exists)
    const latestDraft = await prisma.storefrontDraft.findFirst({
      where: {
        storeId,
        status: 'DRAFT',
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });
    
    if (latestDraft) {
      // Return draft configuration
      const config = parseStorefrontConfig(latestDraft.configJson);
      return NextResponse.json({
        config,
        isDraft: true,
        draftId: latestDraft.id,
        updatedAt: latestDraft.updatedAt,
        createdBy: latestDraft.createdBy,
      });
    }
    
    // No draft exists, return published config
    const config = parseStorefrontConfig(store.storefrontConfig);
    return NextResponse.json({
      config,
      isDraft: false,
    });
    
  } catch (error) {
    console.error('Error fetching draft:', error);
    return NextResponse.json(
      { error: 'Failed to fetch draft configuration' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/stores/[id]/storefront/draft
 * Save draft configuration (create or update)
 */
export async function POST(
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
    
    const storeId = params.id;
    const userId = session.user.id;
    
    // Rate limiting: 50 draft saves per minute
    const allowed = await checkRateLimit(userId, '/api/stores/[id]/storefront/draft', 50, 60000);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }
    
    // Verify store exists
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });
    
    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }
    
    // Check permission
    const hasPermission = await checkStorePermission(userId, storeId);
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to modify this store' },
        { status: 403 }
      );
    }
    
    // Parse and validate request body
    const body = await request.json();
    const { config, description } = body;
    
    if (!config) {
      return NextResponse.json(
        { error: 'Configuration is required' },
        { status: 400 }
      );
    }
    
    // Validate configuration (partial validation - some fields like footer may be added by merge)
    const validationResult = storefrontConfigSchema.safeParse(config);
    
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid configuration', 
          details: validationResult.error.issues 
        },
        { status: 400 }
      );
    }
    
    // Get current draft or create new one
    const existingDraft = await prisma.storefrontDraft.findFirst({
      where: {
        storeId,
        status: 'DRAFT',
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });
    
    // Use config as-is (validation passed)
    const configJson = stringifyStorefrontConfig(config);
    
    let draft;
    if (existingDraft) {
      // Update existing draft
      draft = await prisma.storefrontDraft.update({
        where: { id: existingDraft.id },
        data: {
          configJson,
          description: description || existingDraft.description,
          version: existingDraft.version + 1,
        },
      });
      
      await createAuditLog(
        userId,
        storeId,
        'UPDATE',
        draft.id,
        JSON.stringify({ action: 'draft_updated', version: draft.version })
      );
    } else {
      // Create new draft
      draft = await prisma.storefrontDraft.create({
        data: {
          storeId,
          configJson,
          description: description || 'New draft',
          createdBy: userId,
          status: 'DRAFT',
          version: 1,
        },
      });
      
      await createAuditLog(
        userId,
        storeId,
        'CREATE',
        draft.id,
        JSON.stringify({ action: 'draft_created', version: 1 })
      );
    }
    
    return NextResponse.json({
      success: true,
      draft: {
        id: draft.id,
        version: draft.version,
        updatedAt: draft.updatedAt,
      },
    });
    
  } catch (error) {
    console.error('Error saving draft:', error);
    return NextResponse.json(
      { error: 'Failed to save draft configuration' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/stores/[id]/storefront/draft
 * Discard draft and revert to published configuration
 */
export async function DELETE(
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
    
    const storeId = params.id;
    const userId = session.user.id;
    
    // Check permission
    const hasPermission = await checkStorePermission(userId, storeId);
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to modify this store' },
        { status: 403 }
      );
    }
    
    // Archive all DRAFT status drafts for this store
    const result = await prisma.storefrontDraft.updateMany({
      where: {
        storeId,
        status: 'DRAFT',
      },
      data: {
        status: 'ARCHIVED',
      },
    });
    
    if (result.count === 0) {
      return NextResponse.json(
        { error: 'No draft found to discard' },
        { status: 404 }
      );
    }
    
    await createAuditLog(
      userId,
      storeId,
      'DELETE',
      storeId,
      JSON.stringify({ action: 'drafts_discarded', count: result.count })
    );
    
    return NextResponse.json({
      success: true,
      message: 'Draft discarded successfully',
    });
    
  } catch (error) {
    console.error('Error discarding draft:', error);
    return NextResponse.json(
      { error: 'Failed to discard draft' },
      { status: 500 }
    );
  }
}
