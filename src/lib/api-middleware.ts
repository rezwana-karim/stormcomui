/**
 * API Middleware Utilities
 * Centralized authentication, authorization, and validation helpers for API routes
 * Reduces code duplication across 100+ API route handlers
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { verifyStoreAccess } from '@/lib/get-current-user';
import { checkPermission } from '@/lib/auth-helpers';
import type { Permission } from '@/lib/permissions';
import { apiLogger } from '@/lib/logger';

// ============================================================================
// TYPES
// ============================================================================

export interface AuthenticatedRequest {
  session: {
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
    };
  };
}

export interface ApiHandlerOptions {
  permission?: Permission;
  requireStore?: boolean;
  skipAuth?: boolean;
}

/**
 * Route context type for dynamic API routes in Next.js 16+ App Router
 * 
 * In Next.js 16+, dynamic route segment parameters are now async. This interface
 * types the context object passed to API route handlers, where `params` is a Promise
 * that resolves to the dynamic route segments (e.g., { id: string } for /api/[id]).
 * 
 * This async behavior allows Next.js to optimize route resolution and enables
 * streaming and partial rendering patterns. Always await the params before using them.
 * 
 * @see https://nextjs.org/docs/app/building-your-application/routing/dynamic-routes
 * @example
 * ```typescript
 * export async function GET(req: NextRequest, context: RouteContext<{ id: string }>) {
 *   const params = await context.params; // Await the Promise
 *   const id = params.id; // Now you have the id
 * }
 * ```
 */
export interface RouteContext<T extends Record<string, string> = Record<string, string>> {
  params: Promise<T>;
}

/**
 * Helper to safely extract params from route context
 * 
 * @template T - The expected params shape (e.g., { id: string })
 * @param context - The route context from Next.js containing a params Promise
 * @returns The resolved params object, or null if context/params is undefined
 * 
 * @example
 * const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
 * const id = params?.id || '';
 */
export async function extractParams<T extends Record<string, string>>(
  context: RouteContext<T> | undefined
): Promise<T | null> {
  if (!context?.params) return null;
  return await context.params;
}

export type ApiHandler<T = unknown> = (
  request: NextRequest,
  context?: RouteContext
) => Promise<NextResponse<T>>;

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

export function createErrorResponse(error: string, status: number = 500): NextResponse {
  return NextResponse.json({ error }, { status });
}

export function createSuccessResponse<T>(data: T, status: number = 200): NextResponse {
  return NextResponse.json(data, { status });
}

// ============================================================================
// AUTHENTICATION MIDDLEWARE
// ============================================================================

/**
 * Verify user is authenticated
 * Returns error response if not authenticated, otherwise returns session
 */
export async function requireAuthentication(): Promise<
  | { session: NonNullable<Awaited<ReturnType<typeof getServerSession>>>; error: null }
  | { session: null; error: NextResponse }
> {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    return {
      session: null,
      error: createErrorResponse('Unauthorized', 401),
    };
  }

  return { session, error: null };
}

/**
 * Verify user has required permission
 */
export async function requirePermissionCheck(permission: Permission): Promise<NextResponse | null> {
  const hasAccess = await checkPermission(permission);
  
  if (!hasAccess) {
    return createErrorResponse(
      `Access denied. You do not have permission: ${permission}`,
      403
    );
  }

  return null;
}

/**
 * Verify user has access to specified store
 */
export async function requireStoreAccessCheck(storeId: string): Promise<NextResponse | null> {
  const hasAccess = await verifyStoreAccess(storeId);
  
  if (!hasAccess) {
    return createErrorResponse(
      'Access denied. You do not have permission to access this store.',
      403
    );
  }

  return null;
}

// ============================================================================
// HIGHER-ORDER FUNCTIONS
// ============================================================================

/**
 * Wrap API handler with authentication check
 * Usage: export const GET = withAuth(async (request) => { ... });
 */
export function withAuth<T extends Record<string, string> = Record<string, string>>(
  handler: (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse>
): (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse> {
  return async (request: NextRequest, context?: RouteContext<T>) => {
    const { error } = await requireAuthentication();
    
    if (error) {
      return error;
    }

    return handler(request, context);
  };
}

/**
 * Wrap API handler with permission check
 * Usage: export const GET = withPermission('products:read', async (request) => { ... });
 */
export function withPermission<T extends Record<string, string> = Record<string, string>>(
  permission: Permission,
  handler: (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse>
): (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse> {
  return async (request: NextRequest, context?: RouteContext<T>) => {
    // Check authentication first
    const { error: authError } = await requireAuthentication();
    if (authError) {
      return authError;
    }

    // Check permission
    const permissionError = await requirePermissionCheck(permission);
    if (permissionError) {
      return permissionError;
    }

    return handler(request, context);
  };
}

/**
 * Wrap API handler with store access verification
 * Extracts storeId from query params or request body
 * Usage: export const GET = withStoreAccess(async (request) => { ... });
 */
export function withStoreAccess<T extends Record<string, string> = Record<string, string>>(
  handler: (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse>
): (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse> {
  return async (request: NextRequest, context?: RouteContext<T>) => {
    // Check authentication first
    const { error: authError } = await requireAuthentication();
    if (authError) {
      return authError;
    }

    // Extract storeId from query params
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    if (!storeId) {
      return createErrorResponse('storeId is required', 400);
    }

    // Verify store access
    const accessError = await requireStoreAccessCheck(storeId);
    if (accessError) {
      return accessError;
    }

    return handler(request, context);
  };
}

/**
 * Combine multiple middleware checks
 * Usage: export const GET = withApiMiddleware({ permission: 'products:read', requireStore: true }, handler);
 */
export function withApiMiddleware<T extends Record<string, string> = Record<string, string>>(
  options: ApiHandlerOptions,
  handler: (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse>
): (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse> {
  return async (request: NextRequest, context?: RouteContext<T>) => {
    // Skip auth if specified
    if (!options.skipAuth) {
      const { error: authError } = await requireAuthentication();
      if (authError) {
        return authError;
      }
    }

    // Check permission if specified
    if (options.permission) {
      const permissionError = await requirePermissionCheck(options.permission);
      if (permissionError) {
        return permissionError;
      }
    }

    // Check store access if required
    if (options.requireStore) {
      const { searchParams } = new URL(request.url);
      const storeId = searchParams.get('storeId');

      if (!storeId) {
        return createErrorResponse('storeId is required', 400);
      }

      const accessError = await requireStoreAccessCheck(storeId);
      if (accessError) {
        return accessError;
      }
    }

    return handler(request, context);
  };
}

// ============================================================================
// PAGINATION HELPERS
// ============================================================================

/**
 * Parse and validate pagination parameters from URL search params
 */
export function parsePaginationParams(searchParams: URLSearchParams, defaultPerPage: number = 10, maxPerPage: number = 100) {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
  const perPage = Math.min(
    Math.max(1, parseInt(searchParams.get('perPage') || String(defaultPerPage))),
    maxPerPage
  );

  return { page, perPage };
}

/**
 * Standard pagination structure from service layer
 */
export interface ServicePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext?: boolean;
  hasPrev?: boolean;
}

/**
 * Standard pagination structure for UI layer
 */
export interface UIPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Transform service pagination to UI-expected format
 * Use this when service returns { items: [...], pagination: {...} }
 * but UI expects { data: [...], meta: {...} }
 * 
 * @example
 * const result = await service.list(options);
 * return createSuccessResponse(transformPaginatedResponse(result.items, result.pagination));
 */
export function transformPaginatedResponse<T>(
  data: T[],
  pagination: ServicePagination
): { data: T[]; meta: UIPagination } {
  return {
    data,
    meta: {
      total: pagination.total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: pagination.totalPages,
    },
  };
}

/**
 * Parse common filter parameters
 */
export function parseCommonFilters(searchParams: URLSearchParams) {
  return {
    search: searchParams.get('search') || undefined,
    sortBy: searchParams.get('sortBy') || undefined,
    sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
  };
}

// ============================================================================
// ERROR HANDLING
// ============================================================================

/**
 * Wrap handler with try-catch and standardized error response
 */
export function withErrorHandling<T extends Record<string, string> = Record<string, string>>(
  handler: (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse>,
  errorMessage: string = 'An error occurred'
): (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse> {
  return async (request: NextRequest, context?: RouteContext<T>) => {
    try {
      return await handler(request, context);
    } catch (error) {
      apiLogger.error(errorMessage, error);
      return createErrorResponse(errorMessage, 500);
    }
  };
}

/**
 * Combine all common middleware patterns
 * Usage: export const GET = apiHandler({ permission: 'products:read', requireStore: true }, async (req) => {...});
 */
export function apiHandler<T extends Record<string, string> = Record<string, string>>(
  options: ApiHandlerOptions,
  handler: (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse>
): (request: NextRequest, context?: RouteContext<T>) => Promise<NextResponse> {
  return withErrorHandling(
    withApiMiddleware(options, handler),
    'Failed to process request'
  );
}
