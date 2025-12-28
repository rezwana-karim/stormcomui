/**
 * Organization Member Management API
 * GET /api/organizations/[slug]/members/[id] - Get member details
 * PATCH /api/organizations/[slug]/members/[id] - Update member role
 * DELETE /api/organizations/[slug]/members/[id] - Remove member
 */

import { NextRequest } from 'next/server';
import { 
  apiHandler, 
  RouteContext, 
  extractParams, 
  createSuccessResponse, 
  createErrorResponse,
} from '@/lib/api-middleware';
import { 
  organizationService,
  UpdateMemberRoleSchema,
} from '@/lib/services/organization.service';
import { Role } from '@prisma/client';

type RouteParams = { slug: string; id: string };

// ============================================================================
// GET - Get member details
// ============================================================================

export const GET = apiHandler(
  { permission: 'users:read' },
  async (request: NextRequest, context) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);
    
    const params = await extractParams<RouteParams>(context as RouteContext<RouteParams>);
    const { slug, id } = params || {};
    
    if (!slug || !id) {
      return createErrorResponse('Organization slug and member ID are required', 400);
    }

    // Get organization
    const organization = await organizationService.getBySlug(slug, session?.user?.id);
    
    if (!organization) {
      return createErrorResponse('Organization not found', 404);
    }

    // Verify user is a member
    if (!organization.memberships || organization.memberships.length === 0) {
      return createErrorResponse('You are not a member of this organization', 403);
    }

    // Get member
    const member = await organizationService.getMember(organization.id, id);
    
    if (!member) {
      return createErrorResponse('Member not found', 404);
    }

    return createSuccessResponse({
      id: member.id,
      role: member.role,
      createdAt: member.createdAt,
      user: member.user,
    });
  }
);

// ============================================================================
// PATCH - Update member role
// ============================================================================

export const PATCH = apiHandler(
  { permission: 'users:update' },
  async (request: NextRequest, context) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);
    
    const params = await extractParams<RouteParams>(context as RouteContext<RouteParams>);
    const { slug, id } = params || {};
    
    if (!slug || !id) {
      return createErrorResponse('Organization slug and member ID are required', 400);
    }

    // Get organization
    const organization = await organizationService.getBySlug(slug, session?.user?.id);
    
    if (!organization) {
      return createErrorResponse('Organization not found', 404);
    }

    // Parse body
    const body = await request.json();
    const { role } = UpdateMemberRoleSchema.parse(body);

    try {
      const updated = await organizationService.updateMemberRole(
        organization.id,
        id,
        role as Role,
        session!.user!.id
      );

      return createSuccessResponse({
        id: updated.id,
        role: updated.role,
        user: updated.user,
      });
    } catch (error) {
      return createErrorResponse(
        error instanceof Error ? error.message : 'Failed to update member role',
        403
      );
    }
  }
);

// ============================================================================
// DELETE - Remove member
// ============================================================================

export const DELETE = apiHandler(
  { permission: 'users:delete' },
  async (request: NextRequest, context) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);
    
    const params = await extractParams<RouteParams>(context as RouteContext<RouteParams>);
    const { slug, id } = params || {};
    
    if (!slug || !id) {
      return createErrorResponse('Organization slug and member ID are required', 400);
    }

    // Get organization
    const organization = await organizationService.getBySlug(slug, session?.user?.id);
    
    if (!organization) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      await organizationService.removeMember(
        organization.id,
        id,
        session!.user!.id
      );

      return createSuccessResponse({ 
        success: true, 
        message: 'Member removed successfully' 
      });
    } catch (error) {
      return createErrorResponse(
        error instanceof Error ? error.message : 'Failed to remove member',
        403
      );
    }
  }
);
