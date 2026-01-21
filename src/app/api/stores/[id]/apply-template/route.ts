/**
 * Apply Template to Store API
 * 
 * POST /api/stores/[id]/apply-template - Apply a template to a store
 */

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { getTemplateBySlug } from '@/lib/templates/templates';
import { stringifyStorefrontConfig } from '@/lib/storefront/defaults';
import type { StorefrontConfig } from '@/lib/storefront/types';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const applyTemplateSchema = z.object({
  templateSlug: z.string().min(1, 'Template slug is required'),
  colorSchemeId: z.string().optional(),
  keepExistingProducts: z.boolean().default(true),
  applySampleProducts: z.boolean().default(false),
  applySampleCategories: z.boolean().default(false),
});

/**
 * Check if user has permission to update store
 */
async function checkStorePermission(userId: string, storeId: string): Promise<boolean> {
  // Check if user is super admin
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isSuperAdmin: true },
  });

  if (user?.isSuperAdmin) return true;

  // Check store staff assignment
  const storeStaff = await prisma.storeStaff.findUnique({
    where: {
      userId_storeId: {
        userId,
        storeId,
      },
    },
    select: {
      role: true,
      isActive: true,
    },
  });

  if (!storeStaff?.isActive) return false;

  // Check for appropriate role
  const allowedRoles = ['STORE_ADMIN', 'OWNER', 'ADMIN', 'CONTENT_MANAGER'];
  return storeStaff.role ? allowedRoles.includes(storeStaff.role) : false;
}

export async function POST(
  request: NextRequest,
  props: RouteContext
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id: storeId } = await props.params;

    if (!storeId) {
      return Response.json(
        { error: 'Store ID is required' },
        { status: 400 }
      );
    }

    // Check permission
    const hasPermission = await checkStorePermission(session.user.id, storeId);
    if (!hasPermission) {
      return Response.json(
        { error: 'Forbidden: You do not have permission to update this store' },
        { status: 403 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validation = applyTemplateSchema.safeParse(body);

    if (!validation.success) {
      return Response.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { templateSlug, colorSchemeId } = validation.data;

    // Get the store
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        storefrontConfig: true,
      },
    });

    if (!store) {
      return Response.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    // Try to get template from database first
    let templateConfig: StorefrontConfig | null = null;
    let templateId: string | null = null;

    try {
      const dbTemplate = await prisma.storeTemplate.findUnique({
        where: { slug: templateSlug },
        select: {
          id: true,
          storefrontConfig: true,
          colorSchemes: true,
        },
      });

      if (dbTemplate) {
        templateConfig = JSON.parse(dbTemplate.storefrontConfig);
        templateId = dbTemplate.id;

        // Apply color scheme if specified
        if (colorSchemeId && dbTemplate.colorSchemes) {
          const colorSchemes = JSON.parse(dbTemplate.colorSchemes);
          const selectedScheme = colorSchemes.find((s: { id: string }) => s.id === colorSchemeId);
          if (selectedScheme && templateConfig) {
            templateConfig.theme.colors = {
              ...templateConfig.theme.colors,
              primary: selectedScheme.primary,
              secondary: selectedScheme.secondary,
              accent: selectedScheme.accent,
              background: selectedScheme.background,
            };
          }
        }

        // Increment usage count
        await prisma.storeTemplate.update({
          where: { id: dbTemplate.id },
          data: { usageCount: { increment: 1 } },
        });
      }
    } catch {
      // Database tables might not exist
      console.log('Template table not found, using static data');
    }

    // Fallback to static data
    if (!templateConfig) {
      const staticTemplate = getTemplateBySlug(templateSlug);
      
      if (!staticTemplate || !staticTemplate.storefrontConfig) {
        return Response.json(
          { error: 'Template not found' },
          { status: 404 }
        );
      }

      templateConfig = staticTemplate.storefrontConfig;
      templateId = `static-${templateSlug}`;

      // Apply color scheme if specified
      if (colorSchemeId && staticTemplate.colorSchemes) {
        const selectedScheme = staticTemplate.colorSchemes.find(s => s.id === colorSchemeId);
        if (selectedScheme) {
          templateConfig.theme.colors = {
            ...templateConfig.theme.colors,
            primary: selectedScheme.primary,
            secondary: selectedScheme.secondary,
            accent: selectedScheme.accent,
            background: selectedScheme.background,
          };
        }
      }
    }

    // Customize the template with store name
    templateConfig.hero.title = templateConfig.hero.title.replace(
      /Welcome to .*/,
      `Welcome to ${store.name}`
    );

    // Update store with new config
    await prisma.store.update({
      where: { id: storeId },
      data: {
        storefrontConfig: stringifyStorefrontConfig(templateConfig),
      },
    });

    // Track template usage if db template exists
    if (templateId && !templateId.startsWith('static-')) {
      try {
        await prisma.storeTemplateUsage.upsert({
          where: {
            storeId_templateId: {
              storeId,
              templateId,
            },
          },
          update: {
            appliedAt: new Date(),
            appliedBy: session.user.id,
            configSnapshot: stringifyStorefrontConfig(templateConfig),
          },
          create: {
            storeId,
            templateId,
            appliedBy: session.user.id,
            configSnapshot: stringifyStorefrontConfig(templateConfig),
          },
        });
      } catch {
        // Template usage table might not exist
        console.log('Template usage tracking skipped - table may not exist');
      }
    }

    return Response.json({
      success: true,
      message: 'Template applied successfully',
      storeId,
      templateSlug,
      appliedConfig: templateConfig,
    });
  } catch (error) {
    console.error('Error applying template:', error);
    return Response.json(
      { error: 'Failed to apply template' },
      { status: 500 }
    );
  }
}
