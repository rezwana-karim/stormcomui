/**
 * Review Approval API
 * 
 * Admin endpoint for approving reviews.
 */

import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, RouteContext, extractParams } from '@/lib/api-middleware';
import { ReviewService } from '@/lib/services/review.service';
import { cuidSchema } from '@/lib/validation-utils';
import { z } from 'zod';

const ApproveReviewSchema = z.object({
  storeId: z.string(),
});

/**
 * POST /api/reviews/[id]/approve
 * Approve a review
 */
export const POST = apiHandler({}, async (
  request: NextRequest,
  context
) => {
  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const id = cuidSchema.parse(params?.id || '');
  const body = await request.json();
  const { storeId } = ApproveReviewSchema.parse(body);

  const reviewService = ReviewService.getInstance();
  const review = await reviewService.approveReview(id, storeId);

  return NextResponse.json(review, { status: 200 });
});
