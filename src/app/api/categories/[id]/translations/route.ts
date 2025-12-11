import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Validation schema for category translation
const translationSchema = z.object({
  locale: z.enum(['en', 'bn']),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

/**
 * GET /api/categories/[id]/translations
 * Get all translations for a category
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const categoryId = params.id;

    // Get the category to verify access
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      include: {
        store: {
          include: {
            staff: {
              where: { userId: session.user.id },
            },
          },
        },
      },
    });

    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    // Check if user has access to this store
    if (category.store.staff.length === 0) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get all translations
    const translations = await prisma.categoryTranslation.findMany({
      where: { categoryId },
      orderBy: { locale: 'asc' },
    });

    return NextResponse.json({ translations });
  } catch (error) {
    console.error('Error fetching category translations:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/categories/[id]/translations
 * Create or update a translation for a category
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const categoryId = params.id;
    const body = await request.json();

    // Validate input
    const validationResult = translationSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.issues },
        { status: 400 }
      );
    }

    const data = validationResult.data;

    // Get the category to verify access
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      include: {
        store: {
          include: {
            staff: {
              where: { userId: session.user.id },
            },
          },
        },
      },
    });

    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    // Check if user has access to this store
    if (category.store.staff.length === 0) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Upsert translation
    const translation = await prisma.categoryTranslation.upsert({
      where: {
        categoryId_locale: {
          categoryId,
          locale: data.locale,
        },
      },
      create: {
        categoryId,
        locale: data.locale,
        name: data.name,
        description: data.description,
        metaTitle: data.metaTitle,
        metaDescription: data.metaDescription,
      },
      update: {
        name: data.name,
        description: data.description,
        metaTitle: data.metaTitle,
        metaDescription: data.metaDescription,
      },
    });

    return NextResponse.json({ translation }, { status: 201 });
  } catch (error) {
    console.error('Error creating/updating category translation:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/categories/[id]/translations?locale=bn
 * Delete a translation for a category
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const categoryId = params.id;
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get('locale');

    if (!locale || !['en', 'bn'].includes(locale)) {
      return NextResponse.json(
        { error: 'Invalid locale parameter' },
        { status: 400 }
      );
    }

    // Get the category to verify access
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      include: {
        store: {
          include: {
            staff: {
              where: { userId: session.user.id },
            },
          },
        },
      },
    });

    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    // Check if user has access to this store
    if (category.store.staff.length === 0) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete translation
    await prisma.categoryTranslation.delete({
      where: {
        categoryId_locale: {
          categoryId,
          locale,
        },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting category translation:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
