/**
 * Store Requests API
 */

import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';

const createStoreRequestSchema = z.object({
  storeName: z.string().min(2, 'Store name must be at least 2 characters').max(100),
  storeSlug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens').optional().or(z.literal('')),
  storeDescription: z.string().max(500).optional().or(z.literal('')),
  businessName: z.string().max(200).optional().or(z.literal('')),
  businessCategory: z.string().max(100).optional().or(z.literal('')),
  businessAddress: z.string().max(300).optional().or(z.literal('')),
  businessPhone: z.string().max(20).optional().or(z.literal('')),
  businessEmail: z.string().email('Invalid email address').optional().or(z.literal('')),
});

export const GET = apiHandler(
  { permission: 'store-requests:read' },
  async (_request: NextRequest) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);

    const storeRequests = await prisma.storeRequest.findMany({
      where: { userId: session!.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        createdStore: { select: { id: true, name: true, slug: true } },
        reviewer: { select: { id: true, name: true } },
      },
    });

    return createSuccessResponse({ data: storeRequests });
  }
);

export const POST = apiHandler(
  { permission: 'store-requests:create' },
  async (request: NextRequest) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);

    const user = await prisma.user.findUnique({
      where: { id: session!.user!.id },
      select: { id: true, name: true, email: true, accountStatus: true, businessName: true, businessCategory: true, phoneNumber: true },
    });

    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    if (user.accountStatus !== 'APPROVED') {
      return createErrorResponse('Your account must be approved before requesting a store', 403);
    }

    const existingRequest = await prisma.storeRequest.findFirst({
      where: { userId: session!.user!.id, status: 'PENDING' },
    });

    if (existingRequest) {
      return createErrorResponse('You already have a pending store request', 400);
    }

    const body = await request.json();
    const data = createStoreRequestSchema.parse(body);

    const storeRequest = await prisma.storeRequest.create({
      data: {
        userId: session!.user!.id,
        storeName: data.storeName,
        storeSlug: data.storeSlug || null,
        storeDescription: data.storeDescription || null,
        businessName: data.businessName || user.businessName || null,
        businessCategory: data.businessCategory || user.businessCategory || null,
        businessAddress: data.businessAddress || null,
        businessPhone: data.businessPhone || user.phoneNumber || null,
        businessEmail: data.businessEmail || user.email,
        status: 'PENDING',
      },
      include: { createdStore: { select: { id: true, name: true, slug: true } } },
    });

    return createSuccessResponse({ data: storeRequest }, 201);
  }
);

