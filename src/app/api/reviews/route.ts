/**
 * Reviews API
 */

import { NextRequest } from 'next/server';
import { ReviewService } from '@/lib/services/review.service';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';

const CreateReviewSchema = z.object({
  storeId: z.string(),
  productId: z.string(),
  customerId: z.string().optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().optional(),
  comment: z.string().min(1, 'Comment is required'),
  images: z.array(z.string()).optional(),
  isVerifiedPurchase: z.boolean().optional(),
});

const ListReviewsQuerySchema = z.object({
  storeId: z.string(),
  productId: z.string().optional(),
  customerId: z.string().optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  isApproved: z.enum(['true', 'false']).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sortBy: z.enum(['rating', 'createdAt', 'updatedAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const GET = apiHandler(
  { permission: 'reviews:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const params = Object.fromEntries(searchParams.entries());
    const query = ListReviewsQuerySchema.parse(params);

    if (!query.storeId) {
      return createErrorResponse('Store ID is required', 400);
    }

    const reviewService = ReviewService.getInstance();
    const result = await reviewService.listReviews(query.storeId, {
      page: query.page,
      limit: query.limit,
      search: query.search,
      productId: query.productId,
      customerId: query.customerId,
      rating: query.rating,
      isApproved: query.isApproved === 'true' ? true : query.isApproved === 'false' ? false : undefined,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });

    return createSuccessResponse({
      data: result.reviews,
      meta: result.pagination,
    });
  }
);

export const POST = apiHandler(
  { permission: 'reviews:create' },
  async (request: NextRequest) => {
    const body = await request.json();
    const data = CreateReviewSchema.parse(body);

    const reviewService = ReviewService.getInstance();
    const review = await reviewService.createReview(data);

    return createSuccessResponse({ data: review }, 201);
  }
);

