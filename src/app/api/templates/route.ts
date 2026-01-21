/**
 * Templates API - Categories and Templates Listing
 * 
 * GET /api/templates - Get all template categories with subcategories
 * GET /api/templates?category=ecommerce - Get templates by category
 * GET /api/templates?subcategory=mens-fashion - Get templates by subcategory
 * 
 * Uses static template data from lib/templates.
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

    // Use static template data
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
