import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';

/**
 * Schema for creating/updating product translations
 */
const translationSchema = z.object({
  locale: z.enum(['en', 'bn']),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  shortDescription: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  metaKeywords: z.string().optional(),
});

const bulkTranslationSchema = z.object({
  translations: z.array(translationSchema),
});

/**
 * GET /api/translations/products/[productId]
 * Get all translations for a product
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const { productId } = await params;
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get('locale');

    const where: { productId: string; locale?: string } = { productId };
    if (locale) {
      where.locale = locale;
    }

    const translations = await prisma.productTranslation.findMany({
      where,
      orderBy: { locale: 'asc' },
    });

    // If specific locale requested and not found, return the product's default values
    if (locale && translations.length === 0) {
      const product = await prisma.product.findUnique({
        where: { id: productId },
        select: {
          name: true,
          description: true,
          shortDescription: true,
          metaTitle: true,
          metaDescription: true,
          metaKeywords: true,
        },
      });

      if (product) {
        return NextResponse.json({
          locale,
          ...product,
          isFallback: true,
        });
      }
    }

    return NextResponse.json(translations);
  } catch (error) {
    console.error('Error fetching product translations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch translations' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/translations/products/[productId]
 * Create or update a product translation
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { productId } = await params;
    const body = await request.json();
    
    const parsed = translationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid data', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { locale, ...translationData } = parsed.data;

    // Verify the product exists and user has access
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { store: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Check user has access to this store (simplified - you may want to add proper permission checks)
    const hasAccess = await prisma.storeStaff.findFirst({
      where: {
        storeId: product.storeId,
        userId: session.user.id,
        isActive: true,
      },
    });

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Upsert the translation
    const translation = await prisma.productTranslation.upsert({
      where: {
        productId_locale: {
          productId,
          locale,
        },
      },
      update: translationData,
      create: {
        productId,
        locale,
        ...translationData,
      },
    });

    return NextResponse.json(translation);
  } catch (error) {
    console.error('Error saving product translation:', error);
    return NextResponse.json(
      { error: 'Failed to save translation' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/translations/products/[productId]
 * Bulk update translations for a product
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { productId } = await params;
    const body = await request.json();
    
    const parsed = bulkTranslationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid data', details: parsed.error.issues },
        { status: 400 }
      );
    }

    // Verify the product exists and user has access
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { store: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Check user has access to this store
    const hasAccess = await prisma.storeStaff.findFirst({
      where: {
        storeId: product.storeId,
        userId: session.user.id,
        isActive: true,
      },
    });

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Upsert all translations in a transaction
    const results = await prisma.$transaction(
      parsed.data.translations.map(({ locale, ...translationData }) =>
        prisma.productTranslation.upsert({
          where: {
            productId_locale: {
              productId,
              locale,
            },
          },
          update: translationData,
          create: {
            productId,
            locale,
            ...translationData,
          },
        })
      )
    );

    return NextResponse.json(results);
  } catch (error) {
    console.error('Error bulk updating product translations:', error);
    return NextResponse.json(
      { error: 'Failed to save translations' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/translations/products/[productId]
 * Delete a specific translation
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { productId } = await params;
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get('locale');

    if (!locale) {
      return NextResponse.json(
        { error: 'Locale is required' },
        { status: 400 }
      );
    }

    // Verify the product exists and user has access
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Check user has access to this store
    const hasAccess = await prisma.storeStaff.findFirst({
      where: {
        storeId: product.storeId,
        userId: session.user.id,
        isActive: true,
      },
    });

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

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
      { error: 'Failed to delete translation' },
      { status: 500 }
    );
  }
}
