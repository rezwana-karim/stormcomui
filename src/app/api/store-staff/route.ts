// src/app/api/store-staff/route.ts
// Store Staff API Routes - Manage store-level role assignments

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Role } from '@prisma/client';
import { z } from 'zod';
import {
  apiHandler,
  createSuccessResponse,
  createErrorResponse,
} from '@/lib/api-middleware';
import { verifyStoreAccess } from '@/lib/get-current-user';

const CreateStoreStaffSchema = z.object({
  userId: z.string().cuid('Invalid user ID format'),
  storeId: z.string().cuid('Invalid store ID format'),
  role: z.nativeEnum(Role),
});

// GET /api/store-staff - List store staff
export const GET = apiHandler(
  {},
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    
    if (!storeId) {
      return createErrorResponse('storeId is required', 400);
    }

    // Verify user has access to this store
    const hasAccess = await verifyStoreAccess(storeId);
    if (!hasAccess) {
      return createErrorResponse('Access denied to this store', 403);
    }

    const staff = await prisma.StoreStaff.findMany({
      where: { storeId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        store: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return createSuccessResponse({ staff });
  }
);

// POST /api/store-staff - Assign user to store with role
export const POST = apiHandler(
  { permission: 'staff:create' },
  async (request: NextRequest) => {
    const body = await request.json();
    const validatedData = CreateStoreStaffSchema.parse(body);

    // Verify the creator has access to this store
    const hasAccess = await verifyStoreAccess(validatedData.storeId);
    if (!hasAccess) {
      return createErrorResponse('Access denied to this store', 403);
    }

    // Check if assignment already exists
    const existing = await prisma.StoreStaff.findUnique({
      where: {
        userId_storeId: {
          userId: validatedData.userId,
          storeId: validatedData.storeId,
        },
      },
    });

    if (existing) {
      return createErrorResponse('User is already assigned to this store', 409);
    }

    // Create staff assignment
    const storeStaff = await prisma.StoreStaff.create({
      data: {
        userId: validatedData.userId,
        storeId: validatedData.storeId,
        role: validatedData.role,
        isActive: true,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        store: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return createSuccessResponse(storeStaff, 201);
  }
);

