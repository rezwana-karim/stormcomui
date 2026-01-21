/**
 * Review Detail API
 * 
 * Endpoints for fetching, updating, and deleting individual reviews.
 */

import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, RouteContext, extractParams } from '@/lib/api-middleware';
import { ReviewService } from '@/lib/services/review.service';
import { cuidSchema } from '@/lib/validation-utils';
import { z } from 'zod';

const UpdateReviewSchema = z.object({
  storeId: z.string(),
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().optional(),
  comment: z.string().min(1).optional(),
  images: z.array(z.string()).optional(),
  isApproved: z.boolean().optional(),
});

/**
 * GET /api/reviews/[id]
 * Get single review by ID
 */
export const GET = apiHandler({}, async (
  request: NextRequest,
  context
) => {
  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const id = cuidSchema.parse(params?.id || '');
  const { searchParams } = new URL(request.url);
  const storeId = searchParams.get('storeId');

  if (!storeId) {
    return NextResponse.json(
      { error: 'Store ID is required' },
      { status: 400 }
    );
  }

  const reviewService = ReviewService.getInstance();
  const review = await reviewService.getReviewById(id, storeId);

  return NextResponse.json(review, { status: 200 });
});

/**
 * PATCH /api/reviews/[id]
 * Update review
 */
export const PATCH = apiHandler({}, async (
  request: NextRequest,
  context
) => {
  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const id = cuidSchema.parse(params?.id || '');
  const body = await request.json();
  const data = UpdateReviewSchema.parse(body);

  const reviewService = ReviewService.getInstance();
  const review = await reviewService.updateReview(id, data.storeId, data);

  return NextResponse.json(review, { status: 200 });
});

/**
 * DELETE /api/reviews/[id]
 * Delete review (soft delete)
 */
export const DELETE = apiHandler({}, async (
  request: NextRequest,
  context
) => {
  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const id = cuidSchema.parse(params?.id || '');
  const { searchParams } = new URL(request.url);
  const storeId = searchParams.get('storeId');

  if (!storeId) {
    return NextResponse.json(
      { error: 'Store ID is required' },
      { status: 400 }
    );
  }

  const reviewService = ReviewService.getInstance();
  await reviewService.deleteReview(id, storeId);

  return NextResponse.json(
    { message: 'Review deleted successfully' },
    { status: 200 }
  );
});
