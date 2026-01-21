/**
 * Admin API - List all templates in database
 * For debugging purposes
 */

import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const templates = await prisma.storeTemplate.findMany({
      include: {
        subcategory: {
          include: {
            category: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const categories = await prisma.templateCategory.findMany({
      include: {
        _count: {
          select: {
            subcategories: true,
          },
        },
      },
    });

    const subcategories = await prisma.templateSubcategory.findMany({
      include: {
        _count: {
          select: {
            templates: true,
          },
        },
      },
    });

    return Response.json({
      success: true,
      count: {
        categories: categories.length,
        subcategories: subcategories.length,
        templates: templates.length,
      },
      categories: categories.map(c => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        subcategoriesCount: c._count.subcategories,
      })),
      subcategories: subcategories.map(s => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        templatesCount: s._count.templates,
      })),
      templates: templates.map(t => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        subcategory: t.subcategory.name,
        category: t.subcategory.category.name,
        isFeatured: t.isFeatured,
        isActive: t.isActive,
        thumbnailUrl: t.thumbnailUrl,
      })),
    });
  } catch (error) {
    console.error('Error fetching templates:', error);
    return Response.json(
      { 
        success: false, 
        error: 'Failed to fetch templates',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
