/**
 * Templates API - Categories and Templates Listing
 * 
 * GET /api/templates - Get all template categories with subcategories
 * GET /api/templates?category=ecommerce - Get templates by category
 * GET /api/templates?subcategory=mens-fashion - Get templates by subcategory
 * 
 * Note: Uses static template data. Database models available but seeding not required.
 */

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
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
    const featured = searchParams.get('featured') === 'true';

    // Try to get from database first, fallback to static data
    let categories: TemplateCategory[] = [];
    let subcategories: TemplateSubcategory[] = [];
    let templates: Partial<StoreTemplate>[] = [];

    try {
      // Check if database has template data
      const dbCategories = await prisma.templateCategory.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          subcategories: {
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            include: {
              templates: {
                where: { isActive: true },
                orderBy: featured ? { usageCount: 'desc' } : { sortOrder: 'asc' },
              },
            },
          },
        },
      });

      if (dbCategories.length > 0) {
        // Use database data
        categories = dbCategories.map(cat => ({
          id: cat.id,
          name: cat.name,
          slug: cat.slug as TemplateCategorySlug,
          description: cat.description || undefined,
          icon: cat.icon || 'box',
          image: cat.image || undefined,
          sortOrder: cat.sortOrder,
          isActive: cat.isActive,
          subcategoriesCount: cat.subcategories.length,
          templatesCount: cat.subcategories.reduce((acc, sub) => acc + sub.templates.length, 0),
        }));

        if (categorySlug) {
          const category = dbCategories.find(c => c.slug === categorySlug);
          if (category) {
            subcategories = category.subcategories.map(sub => ({
              id: sub.id,
              categoryId: sub.categoryId,
              name: sub.name,
              slug: sub.slug as TemplateSubcategorySlug,
              description: sub.description || undefined,
              icon: sub.icon || undefined,
              image: sub.image || undefined,
              sortOrder: sub.sortOrder,
              isActive: sub.isActive,
              templatesCount: sub.templates.length,
            }));
          }
        }

        if (subcategorySlug) {
          for (const cat of dbCategories) {
            const sub = cat.subcategories.find(s => s.slug === subcategorySlug);
            if (sub) {
              templates = sub.templates.map(t => ({
                id: t.id,
                subcategoryId: t.subcategoryId,
                name: t.name,
                slug: t.slug,
                description: t.description || undefined,
                shortDescription: t.shortDescription || undefined,
                thumbnailUrl: t.thumbnailUrl || undefined,
                previewImages: t.previewImages ? JSON.parse(t.previewImages) : [],
                demoUrl: t.demoUrl || undefined,
                storefrontConfig: JSON.parse(t.storefrontConfig),
                tags: t.tags ? JSON.parse(t.tags) : [],
                features: t.features ? JSON.parse(t.features) : [],
                colorSchemes: t.colorSchemes ? JSON.parse(t.colorSchemes) : [],
                isPremium: t.isPremium,
                price: t.price,
                usageCount: t.usageCount,
                rating: t.rating,
                reviewCount: t.reviewCount,
                isActive: t.isActive,
                isFeatured: t.isFeatured,
                sortOrder: t.sortOrder,
              }));
              break;
            }
          }
        }

        return Response.json({
          categories,
          subcategories,
          templates,
          source: 'database',
        });
      }
    } catch {
      // Database tables might not exist yet, use static data
      console.log('Template tables not found, using static data');
    }

    // Fallback to static data
    categories = templateCategories.map((cat, index) => ({
      id: `static-${cat.slug}`,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      icon: cat.icon || 'box',
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
      subcategoriesCount: templateSubcategories[cat.slug]?.length || 0,
      templatesCount: templateSubcategories[cat.slug]?.reduce(
        (acc, sub) => acc + (predefinedTemplates[sub.slug]?.length || 0),
        0
      ) || 0,
    }));

    if (categorySlug && templateSubcategories[categorySlug]) {
      subcategories = templateSubcategories[categorySlug].map((sub, index) => ({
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

    if (subcategorySlug) {
      templates = getTemplatesForSubcategory(subcategorySlug).map((t, index) => ({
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
