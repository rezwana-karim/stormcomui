/**
 * Approve Store Request API
 * 
 * Super Admin endpoint to approve a store request and create the store.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendStoreCreatedEmail } from '@/lib/email-service';
import { createTrialSubscription } from '@/lib/subscription';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const approveStoreQuerySchema = z.object({
  requestId: cuidSchema,
});

const approveSchema = z.object({
  subscriptionPlan: z.enum(['FREE', 'BASIC', 'PRO', 'ENTERPRISE']).default('FREE'),
  customSlug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/).optional(),
  adminNote: z.string().max(500).optional(),
});

export const POST = apiHandler(
  { permission: 'admin:manage' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { requestId } = approveStoreQuerySchema.parse({ requestId: params.id });
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    // Check if user is Super Admin
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true, name: true },
    });

    if (!currentUser?.isSuperAdmin) {
      return createErrorResponse('Forbidden - Super Admin access required', 403);
    }

    // Get the store request
    const storeRequest = await prisma.storeRequest.findUnique({
      where: { id: requestId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            accountStatus: true,
          },
        },
      },
    });

    if (!storeRequest) {
      return createErrorResponse('Store request not found', 404);
    }

    if (storeRequest.status !== 'PENDING') {
      return createErrorResponse(
        `Request has already been ${storeRequest.status.toLowerCase()}`,
        400
      );
    }

    // Validate request body
    const body = await request.json().catch(() => ({}));
    const data = approveSchema.parse(body);
    const slug = data.customSlug || storeRequest.storeSlug || storeRequest.storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    // Check if slug is available
    const existingStore = await prisma.store.findUnique({
      where: { slug },
    });

    if (existingStore) {
      return createErrorResponse('Store slug is already taken. Please provide a custom slug.', 400);
    }

    // Create organization and store in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create organization
      const organization = await tx.organization.create({
        data: {
          name: storeRequest.storeName,
          slug: slug,
        },
      });

      // Create membership (user as OWNER)
      await tx.membership.create({
        data: {
          userId: storeRequest.userId,
          organizationId: organization.id,
          role: 'OWNER',
        },
      });

      // Create store with subdomain for multi-tenant routing
      // Subdomain is set to the same value as slug for *.codestormhub.live routing
      const store = await tx.store.create({
        data: {
          organizationId: organization.id,
          name: storeRequest.storeName,
          slug: slug,
          subdomain: slug, // Enable subdomain routing (e.g., {subdomain}.codestormhub.live)
          description: storeRequest.storeDescription,
          email: storeRequest.businessEmail || storeRequest.user.email || '',
          phone: storeRequest.businessPhone,
          address: storeRequest.businessAddress,
          subscriptionPlan: data.subscriptionPlan,
          subscriptionStatus: 'ACTIVE',
        },
      });

      // Add user as store admin
      await tx.storeStaff.create({
        data: {
          userId: storeRequest.userId,
          storeId: store.id,
          role: 'STORE_ADMIN',
          isActive: true,
        },
      });

      // Update store request
      await tx.storeRequest.update({
        where: { id: requestId },
        data: {
          status: 'APPROVED',
          reviewedBy: session.user.id,
          reviewedAt: new Date(),
          createdStoreId: store.id,
        },
      });

      // Update user's account status to APPROVED (so they can login)
      await tx.user.update({
        where: { id: storeRequest.userId },
        data: {
          accountStatus: 'APPROVED',
          statusChangedAt: new Date(),
          statusChangedBy: session.user.id,
          approvedAt: new Date(),
          approvedBy: session.user.id,
        },
      });

      return { organization, store };
    });

    // Create trial subscription for the new store
    try {
      // Find FREE plan or use first available plan
      const freePlan = await prisma.subscriptionPlanModel.findFirst({
        where: {
          OR: [
            { slug: 'free' },
            { tier: 'FREE' },
          ],
          isActive: true,
        },
      });

      const defaultPlan = freePlan || await prisma.subscriptionPlanModel.findFirst({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      });

      if (defaultPlan) {
        await createTrialSubscription(result.store.id, defaultPlan.id);
        console.log(`[Store Approval] Created trial subscription for store ${result.store.id} with plan ${defaultPlan.name}`);
      } else {
        console.warn(`[Store Approval] No subscription plan found. Please seed plans using: npm run db:seed:plans`);
      }
    } catch (error) {
      console.error('[Store Approval] Failed to create trial subscription:', error);
      // Don't fail the store creation, but log the error
    }

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId: storeRequest.userId,
        type: 'STORE_REQUEST_APPROVED',
        title: 'Store Request Approved! 🎉',
        message: `Your request for "${storeRequest.storeName}" has been approved! Your store is now ready.`,
        actionUrl: `/dashboard`,
        actionLabel: 'Go to Dashboard',
      },
    });

    // Log platform activity
    await prisma.platformActivity.create({
      data: {
        actorId: session.user.id,
        targetUserId: storeRequest.userId,
        storeId: result.store.id,
        action: 'STORE_REQUEST_APPROVED',
        entityType: 'StoreRequest',
        entityId: requestId,
        description: `Approved store request for "${storeRequest.storeName}" by ${storeRequest.user.name || storeRequest.user.email}`,
      },
    });

    // Send store created email (async)
    if (storeRequest.user.email) {
      sendStoreCreatedEmail(
        storeRequest.user.email,
        storeRequest.user.name || 'User',
        storeRequest.storeName,
        slug
      ).catch((err) => console.error('Failed to send store created email:', err));
    }

    return createSuccessResponse({
      store: {
        id: result.store.id,
        name: result.store.name,
        slug: result.store.slug,
        organizationId: result.organization.id,
      },
      message: 'Store request approved and store created successfully',
    });
  }
);
