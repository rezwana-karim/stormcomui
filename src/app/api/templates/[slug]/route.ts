/**
 * Template Details API
 * 
 * GET /api/templates/[slug] - Get template details by slug
 */

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getTemplateBySlug } from '@/lib/templates/templates';
import type { StoreTemplate } from '@/lib/templates/types';

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(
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

    const { slug } = await props.params;

    if (!slug) {
      return Response.json(
        { error: 'Template slug is required' },
        { status: 400 }
      );
    }

    // Try database first
    try {
      const dbTemplate = await prisma.storeTemplate.findUnique({
        where: { slug },
        include: {
          subcategory: {
            include: {
              category: true,
            },
          },
        },
      });

      if (dbTemplate) {
        const template: Partial<StoreTemplate> = {
          id: dbTemplate.id,
          subcategoryId: dbTemplate.subcategoryId,
          subcategory: {
            id: dbTemplate.subcategory.id,
            categoryId: dbTemplate.subcategory.categoryId,
            name: dbTemplate.subcategory.name,
            slug: dbTemplate.subcategory.slug as StoreTemplate['subcategory'] extends { slug: infer S } ? S : never,
            description: dbTemplate.subcategory.description || undefined,
            icon: dbTemplate.subcategory.icon || undefined,
            sortOrder: dbTemplate.subcategory.sortOrder,
            isActive: dbTemplate.subcategory.isActive,
            category: dbTemplate.subcategory.category ? {
              id: dbTemplate.subcategory.category.id,
              name: dbTemplate.subcategory.category.name,
              slug: dbTemplate.subcategory.category.slug as StoreTemplate['subcategory'] extends { category: { slug: infer S } | undefined } ? S : never,
              description: dbTemplate.subcategory.category.description || undefined,
              icon: dbTemplate.subcategory.category.icon || 'box',
              sortOrder: dbTemplate.subcategory.category.sortOrder,
              isActive: dbTemplate.subcategory.category.isActive,
            } : undefined,
          },
          name: dbTemplate.name,
          slug: dbTemplate.slug,
          description: dbTemplate.description || undefined,
          shortDescription: dbTemplate.shortDescription || undefined,
          thumbnailUrl: dbTemplate.thumbnailUrl || undefined,
          previewImages: dbTemplate.previewImages ? JSON.parse(dbTemplate.previewImages) : [],
          demoUrl: dbTemplate.demoUrl || undefined,
          storefrontConfig: JSON.parse(dbTemplate.storefrontConfig),
          sampleProducts: dbTemplate.sampleProducts ? JSON.parse(dbTemplate.sampleProducts) : undefined,
          sampleCategories: dbTemplate.sampleCategories ? JSON.parse(dbTemplate.sampleCategories) : undefined,
          tags: dbTemplate.tags ? JSON.parse(dbTemplate.tags) : [],
          features: dbTemplate.features ? JSON.parse(dbTemplate.features) : [],
          colorSchemes: dbTemplate.colorSchemes ? JSON.parse(dbTemplate.colorSchemes) : [],
          isPremium: dbTemplate.isPremium,
          price: dbTemplate.price,
          usageCount: dbTemplate.usageCount,
          rating: dbTemplate.rating,
          reviewCount: dbTemplate.reviewCount,
          isActive: dbTemplate.isActive,
          isFeatured: dbTemplate.isFeatured,
          sortOrder: dbTemplate.sortOrder,
          createdAt: dbTemplate.createdAt,
          updatedAt: dbTemplate.updatedAt,
        };

        return Response.json({
          template,
          source: 'database',
        });
      }
    } catch {
      // Database tables might not exist yet
      console.log('Template table not found, using static data');
    }

    // Fallback to static data
    const staticTemplate = getTemplateBySlug(slug);

    if (!staticTemplate) {
      return Response.json(
        { error: 'Template not found' },
        { status: 404 }
      );
    }

    return Response.json({
      template: {
        ...staticTemplate,
        id: `static-${slug}`,
        usageCount: 0,
        rating: 4.5,
        reviewCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      source: 'static',
    });
  } catch (error) {
    console.error('Error fetching template:', error);
    return Response.json(
      { error: 'Failed to fetch template' },
      { status: 500 }
    );
  }
}
