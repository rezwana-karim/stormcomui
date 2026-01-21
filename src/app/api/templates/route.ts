/**
 * Templates API - Categories and Templates Listing
 * 
 * GET /api/templates - Get all template categories with subcategories
 * GET /api/templates?category=ecommerce - Get templates by category
 * GET /api/templates?subcategory=mens-fashion - Get templates by subcategory
 * 
 * Fetches from database first, falls back to static template data.
 */

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { templateCategories, templateSubcategories } from '@/lib/templates/categories';
import { predefinedTemplates, getTemplatesForSubcategory } from '@/lib/templates/templates';
import type { TemplateCategory, TemplateSubcategory, StoreTemplate, TemplateCategorySlug, TemplateSubcategorySlug } from '@/lib/templates/types';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get('category') as TemplateCategorySlug | null;
    const subcategorySlug = searchParams.get('subcategory') as TemplateSubcategorySlug | null;

    // Try fetching from database first
    try {
      const dbCategories = await prisma.templateCategory.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          subcategories: {
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            include: {
              _count: { select: { templates: true } },
            },
          },
          _count: { select: { subcategories: true } },
        },
      });

      // If we have database records, use them
      if (dbCategories.length > 0) {
        let categories: TemplateCategory[] = [];
        let subcategories: TemplateSubcategory[] = [];
        let templates: Partial<StoreTemplate>[] = [];

        // Map database categories
        categories = dbCategories.map((cat) => ({
          id: cat.id,
          name: cat.name,
          slug: cat.slug as TemplateCategorySlug,
          description: cat.description || '',
          icon: cat.icon || 'box',
          sortOrder: cat.sortOrder,
          isActive: cat.isActive,
          subcategoriesCount: cat._count.subcategories,
          templatesCount: cat.subcategories.reduce((acc, sub) => acc + sub._count.templates, 0),
        }));

        // If category is selected, get its subcategories
        if (categorySlug) {
          const category = dbCategories.find(c => c.slug === categorySlug);
          if (category) {
            subcategories = category.subcategories.map((sub) => ({
              id: sub.id,
              categoryId: category.id,
              name: sub.name,
              slug: sub.slug as TemplateSubcategorySlug,
              description: sub.description || '',
              icon: sub.icon || undefined,
              sortOrder: sub.sortOrder,
              isActive: sub.isActive,
              templatesCount: sub._count.templates,
            }));
          }
        }

        // If subcategory is selected, get its templates
        if (subcategorySlug) {
          const dbTemplates = await prisma.storeTemplate.findMany({
            where: {
              subcategory: { slug: subcategorySlug },
              isActive: true,
            },
            orderBy: [
              { isFeatured: 'desc' },
              { sortOrder: 'asc' },
            ],
          });

          templates = dbTemplates.map((t) => ({
            id: t.id,
            subcategoryId: t.subcategoryId,
            name: t.name,
            slug: t.slug,
            description: t.description || undefined,
            shortDescription: t.shortDescription || undefined,
            thumbnailUrl: t.thumbnailUrl || undefined,
            demoUrl: t.demoUrl || undefined,
            storefrontConfig: t.storefrontConfig ? JSON.parse(t.storefrontConfig) : undefined,
            tags: t.tags ? JSON.parse(t.tags) : undefined,
            features: t.features ? JSON.parse(t.features) : undefined,
            colorSchemes: t.colorSchemes ? JSON.parse(t.colorSchemes) : undefined,
            isPremium: t.isPremium,
            price: t.price,
            usageCount: t.usageCount,
            rating: t.rating,
            reviewCount: t.reviewCount,
            isActive: t.isActive,
            isFeatured: t.isFeatured,
            sortOrder: t.sortOrder,
            createdAt: t.createdAt,
            updatedAt: t.updatedAt,
          }));
        }

        return Response.json({
          categories,
          subcategories,
          templates,
          source: 'database',
        });
      }
    } catch (dbError) {
      console.log('Database templates not available, using static data:', dbError);
    }

    // Fallback to static template data
    let categories: TemplateCategory[] = [];
    let subcategories: TemplateSubcategory[] = [];
    let templates: Partial<StoreTemplate>[] = [];

    // Build categories list
    categories = templateCategories.map((cat) => ({
      id: `static-${cat.slug}`,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      icon: cat.icon || 'box',
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
      subcategoriesCount: templateSubcategories[cat.slug]?.length || 0,
      templatesCount: templateSubcategories[cat.slug]?.reduce(
        (acc: number, sub) => acc + (predefinedTemplates[sub.slug]?.length || 0),
        0
      ) || 0,
    }));

    // Build subcategories for selected category
    if (categorySlug && templateSubcategories[categorySlug]) {
      subcategories = templateSubcategories[categorySlug].map((sub) => ({
        id: `static-${sub.slug}`,
        categoryId: `static-${categorySlug}`,
        name: sub.name,
        slug: sub.slug,
        description: sub.description,
        icon: sub.icon,
        sortOrder: sub.sortOrder,
        isActive: sub.isActive,
        templatesCount: predefinedTemplates[sub.slug]?.length || 0,
      }));
    }

    // Build templates for selected subcategory
    if (subcategorySlug) {
      templates = getTemplatesForSubcategory(subcategorySlug).map((t) => ({
        ...t,
        id: `static-${t.slug}`,
        subcategoryId: `static-${subcategorySlug}`,
        usageCount: 0,
        rating: 4.5,
        reviewCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
    }

    return Response.json({
      categories,
      subcategories,
      templates,
      source: 'static',
    });
  } catch (error) {
    console.error('Error fetching templates:', error);
    return Response.json(
      { error: 'Failed to fetch templates' },
      { status: 500 }
    );
  }
}
