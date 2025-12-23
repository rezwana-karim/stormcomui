/**
 * Product Reviews Summary API
 * 
 * Public endpoint for getting product review statistics.
 */

import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, RouteContext, extractParams } from '@/lib/api-middleware';
import { ReviewService } from '@/lib/services/review.service';
import { cuidSchema } from '@/lib/validation-utils';
import { z } from 'zod';

const ListReviewsQuerySchema = z.object({
  storeId: z.string(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sortBy: z.enum(['rating', 'createdAt', 'updatedAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

/**
 * GET /api/products/[id]/reviews
 * Get product reviews and statistics
 */
export const GET = apiHandler({}, async (
  request: NextRequest,
  context
) => {
  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const productId = cuidSchema.parse(params?.id || '');
  const { searchParams } = new URL(request.url);
  const queryParams = Object.fromEntries(searchParams.entries());

  const query = ListReviewsQuerySchema.parse(queryParams);

  if (!query.storeId) {
    return NextResponse.json(
      { error: 'Store ID is required' },
      { status: 400 }
    );
  }

  const reviewService = ReviewService.getInstance();

  // Get rating stats
  const stats = await reviewService.getProductRatingStats(productId, query.storeId);

  // Get approved reviews
  const reviewsResult = await reviewService.listReviews(query.storeId, {
    productId,
    isApproved: true,
    page: query.page || 1,
    limit: query.limit || 20,
    sortBy: query.sortBy || 'createdAt',
    sortOrder: query.sortOrder || 'desc',
  });

  return NextResponse.json(
    {
      stats,
      reviews: reviewsResult.reviews,
      pagination: reviewsResult.pagination,
    },
    { status: 200 }
  );
});
