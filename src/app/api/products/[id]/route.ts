// src/app/api/products/[id]/route.ts
// Product Detail API Routes - Get, Update, Delete

import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { verifyStoreAccess } from '@/lib/get-current-user';
import { ProductService } from '@/lib/services/product.service';
import { z } from 'zod';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET /api/products/[id] - Get product by ID
export const GET = apiHandler(
  { permission: 'products:read' },
  async (request, context) => {
    const params = await (context as RouteContext).params;
    const { id } = z.object({ id: cuidSchema }).parse(params);

    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    
    if (!storeId) {
      throw new Error('storeId is required');
    }

    // Verify user has access to this store
    const hasStoreAccess = await verifyStoreAccess(storeId);
    if (!hasStoreAccess) {
      throw new Error('Access denied. You do not have permission to access this store.');
    }

    const productService = ProductService.getInstance();
    const product = await productService.getProductById(id, storeId);

    if (!product) {
      throw new Error('Product not found');
    }

    return createSuccessResponse(product);
  }
);

// PATCH /api/products/[id] - Update product
export const PATCH = apiHandler(
  { permission: 'products:update' },
  async (request, context) => {
    const params = await (context as RouteContext).params;
    const { id } = z.object({ id: cuidSchema }).parse(params);

    const body = await request.json();
    
    // Get storeId from request body
    const storeId = body.storeId;
    
    console.log('[UPDATE PRODUCT] Starting update for productId:', id);
    console.log('[UPDATE PRODUCT] storeId from body:', storeId);
    console.log('[UPDATE PRODUCT] variants count:', body.variants?.length || 0);
    
    if (!storeId) {
      throw new Error('storeId is required');
    }

    // Verify user has access to this store
    const hasStoreAccess = await verifyStoreAccess(storeId);
    console.log('[UPDATE PRODUCT] hasStoreAccess:', hasStoreAccess);
    
    if (!hasStoreAccess) {
      throw new Error('Access denied. You do not have permission to modify products in this store.');
    }

    try {
      const productService = ProductService.getInstance();
      const product = await productService.updateProduct(
        id,
        storeId,
        body
      );
      
      console.log('[UPDATE PRODUCT] Success! Updated product:', product?.name);
      return createSuccessResponse(product);
    } catch (error) {
      console.error('[UPDATE PRODUCT] Error:', error);
      throw error;
    }
  }
);

// DELETE /api/products/[id] - Delete product (soft delete)
export const DELETE = apiHandler(
  { permission: 'products:delete' },
  async (request, context) => {
    const params = await (context as RouteContext).params;
    const { id } = z.object({ id: cuidSchema }).parse(params);

    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    
    if (!storeId) {
      throw new Error('storeId is required');
    }

    // Verify user has access to this store
    const hasStoreAccess = await verifyStoreAccess(storeId);
    if (!hasStoreAccess) {
      throw new Error('Access denied. You do not have permission to delete products in this store.');
    }

    const productService = ProductService.getInstance();
    
    // Soft delete (sets deletedAt timestamp)
    await productService.deleteProduct(id, storeId);

    return createSuccessResponse({ 
      success: true,
      message: 'Product deleted successfully',
      deletedAt: new Date().toISOString()
    });
  }
);

// PUT /api/products/[id] - Full product update (replaces all fields)
export const PUT = apiHandler(
  { permission: 'products:update' },
  async (request, context) => {
    const params = await (context as RouteContext).params;
    const { id } = z.object({ id: cuidSchema }).parse(params);

    const body = await request.json();
    
    // Get storeId from request body
    const storeId = body.storeId;
    
    if (!storeId) {
      throw new Error('storeId is required');
    }

    // Verify user has access to this store
    const hasStoreAccess = await verifyStoreAccess(storeId);
    if (!hasStoreAccess) {
      throw new Error('Access denied. You do not have permission to modify products in this store.');
    }

    const productService = ProductService.getInstance();
    const product = await productService.updateProduct(
      id,
      storeId,
      body
    );

    return createSuccessResponse(product);
  }
);
