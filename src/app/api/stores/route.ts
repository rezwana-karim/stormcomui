// src/app/api/stores/route.ts
import { NextRequest } from 'next/server';
import { StoreService, CreateStoreSchema } from '@/lib/services/store.service';
import { SubscriptionPlan, SubscriptionStatus } from '@prisma/client';
import { apiHandler, parsePaginationParams, createSuccessResponse } from '@/lib/api-middleware';
import { getUserContext } from '@/lib/auth-helpers';

export const GET = apiHandler(
  { permission: 'stores:read' },
  async (request: NextRequest) => {
    const { getServerSession } = await import('next-auth/next');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);
    
    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 20, 100);
    
    const queryInput = {
      page,
      limit: perPage,
      search: searchParams.get('search') || undefined,
      subscriptionPlan: searchParams.get('subscriptionPlan') as SubscriptionPlan | undefined,
      subscriptionStatus: searchParams.get('subscriptionStatus') as SubscriptionStatus | undefined,
      sortBy: (searchParams.get('sortBy') || 'createdAt') as 'name' | 'createdAt' | 'updatedAt',
      sortOrder: (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc',
    };

    const userContext = await getUserContext();
    
    let effectiveRole: string | undefined;
    let userStoreId: string | undefined;
    let userOrganizationId: string | undefined;
    
    if (userContext) {
      if (userContext.isSuperAdmin) {
        effectiveRole = 'SUPER_ADMIN';
      } else if (userContext.storeRole) {
        effectiveRole = userContext.storeRole;
        userStoreId = userContext.storeId;
      } else if (userContext.organizationRole) {
        effectiveRole = userContext.organizationRole;
        userOrganizationId = userContext.organizationId;
        userStoreId = userContext.storeId;
      }
    }

    const storeService = StoreService.getInstance();
    const result = await storeService.list(
      queryInput,
      session!.user!.id,
      effectiveRole,
      userStoreId,
      userOrganizationId
    );

    // Transform response to match UI's expected format
    // UI expects: { data: Store[], meta: { total, page, limit, totalPages } }
    return createSuccessResponse({
      data: result.stores,
      meta: {
        total: result.pagination.total,
        page: result.pagination.page,
        limit: result.pagination.limit,
        totalPages: result.pagination.totalPages,
      },
    });
  }
);

export const POST = apiHandler(
  { permission: 'stores:create' },
  async (request: NextRequest) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const { requireOrganizationId } = await import('@/lib/get-current-user');
    
    const session = await getServerSession(authOptions);
    const organizationId = await requireOrganizationId();
    
    const body = await request.json();
    const validatedData = CreateStoreSchema.parse(body);

    const storeService = StoreService.getInstance();
    const store = await storeService.create({
      ...validatedData,
      organizationId,
    }, session!.user!.id);

    return createSuccessResponse({ data: store }, 201);
  }
);
