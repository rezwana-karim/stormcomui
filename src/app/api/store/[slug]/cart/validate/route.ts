// src/app/api/store/[slug]/cart/validate/route.ts
// Cart validation API - Validates cart items against current database

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Validation schema for cart items
const validateCartSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string().cuid('Invalid product ID'),
      variantId: z.string().cuid('Invalid variant ID').optional().nullable(),
      quantity: z.number().int().positive('Quantity must be positive'),
    })
  ),
});

/**
 * POST /api/store/[slug]/cart/validate
 * Validates cart items against current database state
 * Returns valid items with current prices and invalid item IDs
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // Validate store exists
    const store = await prisma.store.findUnique({
      where: { slug, deletedAt: null },
      select: { id: true },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    // Parse and validate request body
    const body = await request.json();
    const { items } = validateCartSchema.parse(body);

    if (items.length === 0) {
      return NextResponse.json({ validItems: [], invalidItems: [] });
    }

    // Fetch products and variants
    const productIds = items.map((item) => item.productId);
    const variantIds = items
      .filter((item) => item.variantId)
      .map((item) => item.variantId!);

    // Define product and variant types based on Prisma select
    type ProductSelect = {
      id: string;
      name: string;
      slug: string;
      price: number;
      inventoryQty: number;
      trackInventory: boolean;
      thumbnailUrl: string | null;
    };

    type VariantSelect = {
      id: string;
      productId: string;
      name: string;
      sku: string;
      price: number | null;
      inventoryQty: number;
    };

    const [products, variants] = await Promise.all([
      prisma.product.findMany({
        where: {
          id: { in: productIds },
          storeId: store.id,
          status: 'ACTIVE',
          deletedAt: null,
        },
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          inventoryQty: true,
          trackInventory: true,
          thumbnailUrl: true,
        },
      }) as Promise<ProductSelect[]>,
      variantIds.length > 0
        ? (prisma.productVariant.findMany({
            where: {
              id: { in: variantIds },
              product: { storeId: store.id },
            },
            select: {
              id: true,
              productId: true,
              name: true,
              sku: true,
              price: true,
              inventoryQty: true,
            },
          }) as Promise<VariantSelect[]>)
        : Promise.resolve([] as VariantSelect[]),
    ]);

    const productMap = new Map<string, ProductSelect>(products.map((p) => [p.id, p]));
    const variantMap = new Map<string, VariantSelect>(variants.map((v) => [v.id, v]));

    const validItems: Array<{
      productId: string;
      variantId?: string | null;
      productName: string;
      productSlug: string;
      variantSku?: string;
      price: number;
      quantity: number;
      maxQuantity: number;
      thumbnailUrl?: string | null;
    }> = [];

    const invalidItems: Array<{
      productId: string;
      variantId?: string | null;
      reason: string;
    }> = [];

    for (const item of items) {
      const product = productMap.get(item.productId);

      if (!product) {
        invalidItems.push({
          productId: item.productId,
          variantId: item.variantId,
          reason: 'Product not found or no longer available',
        });
        continue;
      }

      if (item.variantId) {
        const variant = variantMap.get(item.variantId);
        if (!variant) {
          invalidItems.push({
            productId: item.productId,
            variantId: item.variantId,
            reason: 'Variant not found',
          });
          continue;
        }

        const price = variant.price ?? product.price;
        const maxQuantity = variant.inventoryQty;
        const quantity = Math.min(item.quantity, maxQuantity);

        if (maxQuantity === 0) {
          invalidItems.push({
            productId: item.productId,
            variantId: item.variantId,
            reason: 'Out of stock',
          });
          continue;
        }

        validItems.push({
          productId: product.id,
          variantId: variant.id,
          productName: product.name,
          productSlug: product.slug,
          variantSku: variant.sku,
          price,
          quantity,
          maxQuantity,
          thumbnailUrl: product.thumbnailUrl,
        });
      } else {
        const maxQuantity = product.trackInventory ? product.inventoryQty : 999;
        const quantity = Math.min(item.quantity, maxQuantity);

        if (product.trackInventory && product.inventoryQty === 0) {
          invalidItems.push({
            productId: item.productId,
            reason: 'Out of stock',
          });
          continue;
        }

        validItems.push({
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          price: product.price,
          quantity,
          maxQuantity,
          thumbnailUrl: product.thumbnailUrl,
        });
      }
    }

    return NextResponse.json({ validItems, invalidItems });
  } catch (error) {
    console.error('POST /api/store/[slug]/cart/validate error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to validate cart' },
      { status: 500 }
    );
  }
}
