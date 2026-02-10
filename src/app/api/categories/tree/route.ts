// src/app/api/categories/tree/route.ts
// Category Tree API Route - Get hierarchical category structure

import { NextRequest, NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-middleware';
import { CategoryService } from '@/lib/services/category.service';
import { getCurrentStoreId } from '@/lib/get-current-user';

// GET /api/categories/tree - Get category tree
export const GET = apiHandler({}, async (_request: NextRequest) => {
  const storeId = await getCurrentStoreId();
  if (!storeId) {
    return NextResponse.json({ error: 'No store found for user' }, { status: 400 });
  }

  const categoryService = CategoryService.getInstance();
  const tree = await categoryService.getCategoryTree(storeId);

  return NextResponse.json({ tree });
});

