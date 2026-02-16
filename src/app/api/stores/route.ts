// src/app/api/stores/route.ts
import { NextRequest } from 'next/server';
import { StoreService, CreateStoreSchema } from '@/lib/services/store.service';
import { SubscriptionPlanTier, SubscriptionStatus } from '@prisma/client';
import { apiHandler, parsePaginationParams, createSuccessResponse, transformPaginatedResponse } from '@/lib/api-middleware';
import { getUserContext } from '@/lib/auth-helpers';

export const GET = apiHandler(
  {},
  async (request: NextRequest) => {
    try {
      const { getServerSession } = await import('next-auth/next');
      const { authOptions } = await import('@/lib/auth');
      const session = await getServerSession(authOptions);
      
      if (!session?.user?.id) {
        console.error('[GET /api/stores] No session or user ID');
        return new Response(JSON.stringify({ error: 'No session' }), { status: 401 });
      }
      
      const { searchParams } = new URL(request.url);
      const { page, perPage } = parsePaginationParams(searchParams, 20, 100);
      
      const queryInput = {
        page,
        limit: perPage,
        search: searchParams.get('search') || undefined,
        subscriptionPlan: searchParams.get('subscriptionPlan') as SubscriptionPlanTier | undefined,
        subscriptionStatus: searchParams.get('subscriptionStatus') as SubscriptionStatus | undefined,
        sortBy: (searchParams.get('sortBy') || 'createdAt') as 'name' | 'createdAt' | 'updatedAt',
        sortOrder: (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc',
      };

      if (process.env.NODE_ENV === 'development') {
        console.log('[GET /api/stores] Calling getUserContext...');
      }
      const userContext = await getUserContext();
      if (process.env.NODE_ENV === 'development') {
        console.log('[GET /api/stores] userContext:', userContext ? 'exists' : 'null');
      }
      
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

      if (process.env.NODE_ENV === 'development') {
        console.log('[GET /api/stores] Role context:', { effectiveRole, userStoreId, userOrganizationId });
      }
      
      const storeService = StoreService.getInstance();
      if (process.env.NODE_ENV === 'development') {
        console.log('[GET /api/stores] Calling storeService.list...');
      }
      
      const result = await storeService.list(
        queryInput,
        session.user.id,
        effectiveRole,
        userStoreId,
        userOrganizationId
      );

      console.log('[GET /api/stores] storeService.list returned:', result ? { storesCount: result.stores?.length, hasPagination: !!result.pagination } : 'null');
      
      // Transform response to match UI's expected format using helper
      return createSuccessResponse(transformPaginatedResponse(result.stores, result.pagination));
    } catch (error) {
      console.error('[GET /api/stores] Error:', error instanceof Error ? error.message : error);
      console.error('[GET /api/stores] Full error:', error);
      throw error;
    }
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

