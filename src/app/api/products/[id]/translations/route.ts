import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Validation schema for translation
const translationSchema = z.object({
  locale: z.enum(['en', 'bn']),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  shortDescription: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

/**
 * GET /api/products/[id]/translations
 * Get all translations for a product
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
    const productId = params.id;

    // Get the product to verify access
    const product = await prisma.product.findUnique({
      where: { id: productId },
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

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Check if user has access to this store
    if (product.store.staff.length === 0) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get all translations
    const translations = await prisma.productTranslation.findMany({
      where: { productId },
      orderBy: { locale: 'asc' },
    });

    return NextResponse.json({ translations });
  } catch (error) {
    console.error('Error fetching product translations:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/products/[id]/translations
 * Create or update a translation for a product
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
    const productId = params.id;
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

    // Get the product to verify access
    const product = await prisma.product.findUnique({
      where: { id: productId },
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

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Check if user has access to this store
    if (product.store.staff.length === 0) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Upsert translation
    const translation = await prisma.productTranslation.upsert({
      where: {
        productId_locale: {
          productId,
          locale: data.locale,
        },
      },
      create: {
        productId,
        locale: data.locale,
        name: data.name,
        description: data.description,
        shortDescription: data.shortDescription,
        metaTitle: data.metaTitle,
        metaDescription: data.metaDescription,
      },
      update: {
        name: data.name,
        description: data.description,
        shortDescription: data.shortDescription,
        metaTitle: data.metaTitle,
        metaDescription: data.metaDescription,
      },
    });

    return NextResponse.json({ translation }, { status: 201 });
  } catch (error) {
    console.error('Error creating/updating product translation:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/products/[id]/translations?locale=bn
 * Delete a translation for a product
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
    const productId = params.id;
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get('locale');

    if (!locale || !['en', 'bn'].includes(locale)) {
      return NextResponse.json(
        { error: 'Invalid locale parameter' },
        { status: 400 }
      );
    }

    // Get the product to verify access
    const product = await prisma.product.findUnique({
      where: { id: productId },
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

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Check if user has access to this store
    if (product.store.staff.length === 0) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete translation
    await prisma.productTranslation.delete({
      where: {
        productId_locale: {
          productId,
          locale,
        },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting product translation:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
