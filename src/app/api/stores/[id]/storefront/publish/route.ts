/**
 * Publish Storefront Configuration API
 *
 * Publishes draft changes to live storefront and creates version snapshot.
 * This makes draft changes visible to customers.
 *
 * POST /api/stores/[id]/storefront/publish
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { canPublishStore } from '@/lib/store-permissions';
import { storefrontConfigSchema } from '@/lib/storefront/validation';

/**
 * POST /api/stores/[id]/storefront/publish
 * Publish draft configuration to live
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const resolvedParams = await params;
    
    // Use centralized permission checking (only org owners/admins can publish)
    const hasPermission = await canPublishStore(session.user.id, resolvedParams.id);
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden - Only admins can publish changes' },
        { status: 403 }
      );
    }

    // Get store with current config and draft
    const store = await prisma.store.findUnique({
      where: { id: resolvedParams.id },
      select: {
        storefrontConfig: true,
        storefrontConfigDraft: true,
        storefrontConfigVersions: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    if (!store.storefrontConfigDraft) {
      return NextResponse.json(
        { error: 'No draft changes to publish' },
        { status: 400 }
      );
    }

    // Validate draft against canonical schema before publishing to live
    try {
      const draftParsed = JSON.parse(store.storefrontConfigDraft);
      const validation = storefrontConfigSchema.safeParse(draftParsed);
      if (!validation.success) {
        console.error(
          `[Publish] Draft validation failed for store ${resolvedParams.id}:`,
          validation.error.flatten(),
        );
        return NextResponse.json(
          { error: 'Draft contains invalid configuration. Please fix errors before publishing.' },
          { status: 400 }
        );
      }
    } catch {
      return NextResponse.json(
        { error: 'Draft configuration is corrupted. Please save a new draft.' },
        { status: 400 }
      );
    }

    // Create version snapshot of current live config with robust error handling
    const versionsRaw: unknown = (() => {
      if (!store.storefrontConfigVersions) {
        return [];
      }
      try {
        const parsed = JSON.parse(store.storefrontConfigVersions);
        if (Array.isArray(parsed)) {
          return parsed;
        }
        console.error(
          `[Publish] Invalid storefrontConfigVersions structure for store ${resolvedParams.id}; expected array. Skipping existing versions.`
        );
        return [];
      } catch (parseError) {
        console.error(
          `[Publish] Failed to parse storefrontConfigVersions JSON for store ${resolvedParams.id}. Skipping existing versions.`,
          parseError
        );
        return [];
      }
    })();

    const versions: Array<{
      config: unknown;
      publishedAt: string;
      publishedBy: string;
      version: number;
    }> = Array.isArray(versionsRaw) ? versionsRaw : [];

    // Add current live config to version history (if exists)
    if (store.storefrontConfig) {
      try {
        const parsedConfig: unknown = JSON.parse(store.storefrontConfig);

        // Basic validation: ensure config is a non-null object
        if (parsedConfig === null || typeof parsedConfig !== 'object') {
          console.error(
            `[Publish] Invalid storefrontConfig structure for store ${resolvedParams.id}; expected non-null object. Skipping version snapshot.`
          );
        } else {
          versions.push({
            config: parsedConfig,
            publishedAt: new Date().toISOString(),
            publishedBy: session.user.id,
            version: versions.length + 1,
          });

          // Keep only last 20 versions
          if (versions.length > 20) {
            versions.shift();
          }
        }
      } catch (parseError) {
        console.error(
          `[Publish] Failed to parse storefrontConfig JSON for store ${resolvedParams.id}. Skipping version snapshot.`,
          parseError
        );
        // Continue with publish even if snapshot creation fails
      }
    }

    // Publish draft to live and clear draft
    await prisma.store.update({
      where: { id: resolvedParams.id },
      data: {
        storefrontConfig: store.storefrontConfigDraft,
        storefrontConfigDraft: null,
        storefrontConfigVersions: JSON.stringify(versions),
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Changes published successfully',
      version: versions.length,
    });
  } catch (error) {
    console.error('Failed to publish config:', error);
    return NextResponse.json(
      { error: 'Failed to publish configuration' },
      { status: 500 }
    );
  }
}
