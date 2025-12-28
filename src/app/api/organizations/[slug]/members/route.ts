/**
 * Organization Members API
 * GET /api/organizations/[slug]/members - List organization members
 */

import { NextRequest } from 'next/server';
import { Role } from '@prisma/client';
import { 
  apiHandler, 
  RouteContext, 
  extractParams, 
  createSuccessResponse, 
  createErrorResponse,
  parsePaginationParams,
} from '@/lib/api-middleware';
import { organizationService } from '@/lib/services/organization.service';

// ============================================================================
// GET - List organization members
// ============================================================================

export const GET = apiHandler(
  { permission: 'users:read' },
  async (request: NextRequest, context) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);
    
    const params = await extractParams<{ slug: string }>(context as RouteContext<{ slug: string }>);
    const slug = params?.slug;
    
    if (!slug) {
      return createErrorResponse('Organization slug is required', 400);
    }

    // Get organization and verify membership
    const organization = await organizationService.getBySlug(slug, session?.user?.id);
    
    if (!organization) {
      return createErrorResponse('Organization not found', 404);
    }

    // Verify user is a member
    if (!organization.memberships || organization.memberships.length === 0) {
      return createErrorResponse('You are not a member of this organization', 403);
    }

    // Parse query params
    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 20, 100);
    const role = searchParams.get('role') as Role | null;
    const search = searchParams.get('search') || undefined;

    // Get members
    const result = await organizationService.listMembers(organization.id, {
      page,
      limit: perPage,
      role: role || undefined,
      search,
    });

    return createSuccessResponse({
      members: result.members.map(m => ({
        id: m.id,
        role: m.role,
        createdAt: m.createdAt,
        user: m.user,
      })),
      pagination: result.pagination,
    });
  }
);
