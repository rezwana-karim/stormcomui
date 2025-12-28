/**
 * Organization Details API
 * GET /api/organizations/[slug] - Get organization details
 * PATCH /api/organizations/[slug] - Update organization
 * DELETE /api/organizations/[slug] - Delete organization
 */

import { NextRequest } from 'next/server';
import { 
  apiHandler, 
  RouteContext, 
  extractParams, 
  createSuccessResponse, 
  createErrorResponse 
} from '@/lib/api-middleware';
import { 
  organizationService, 
  UpdateOrganizationSchema 
} from '@/lib/services/organization.service';

// ============================================================================
// GET - Get organization details
// ============================================================================

export const GET = apiHandler(
  { permission: 'org:read' },
  async (request: NextRequest, context) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);
    
    const params = await extractParams<{ slug: string }>(context as RouteContext<{ slug: string }>);
    const slug = params?.slug;
    
    if (!slug) {
      return createErrorResponse('Organization slug is required', 400);
    }

    const organization = await organizationService.getBySlug(slug, session?.user?.id);
    
    if (!organization) {
      return createErrorResponse('Organization not found', 404);
    }

    // Verify user is a member
    const membership = organization.memberships;
    if (!membership || membership.length === 0) {
      return createErrorResponse('You are not a member of this organization', 403);
    }

    return createSuccessResponse({
      ...organization,
      userRole: membership[0]?.role,
    });
  }
);

// ============================================================================
// PATCH - Update organization
// ============================================================================

export const PATCH = apiHandler(
  { permission: 'org:update' },
  async (request: NextRequest, context) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);
    
    const params = await extractParams<{ slug: string }>(context as RouteContext<{ slug: string }>);
    const slug = params?.slug;
    
    if (!slug) {
      return createErrorResponse('Organization slug is required', 400);
    }

    // Get organization
    const organization = await organizationService.getBySlug(slug, session?.user?.id);
    
    if (!organization) {
      return createErrorResponse('Organization not found', 404);
    }

    // Parse and validate body
    const body = await request.json();
    const validatedData = UpdateOrganizationSchema.parse(body);

    try {
      const updated = await organizationService.update(
        organization.id, 
        validatedData, 
        session!.user!.id
      );

      return createSuccessResponse(updated);
    } catch (error) {
      return createErrorResponse(
        error instanceof Error ? error.message : 'Failed to update organization',
        403
      );
    }
  }
);

// ============================================================================
// DELETE - Delete organization
// ============================================================================

export const DELETE = apiHandler(
  { permission: 'org:delete' },
  async (request: NextRequest, context) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);
    
    const params = await extractParams<{ slug: string }>(context as RouteContext<{ slug: string }>);
    const slug = params?.slug;
    
    if (!slug) {
      return createErrorResponse('Organization slug is required', 400);
    }

    // Get organization
    const organization = await organizationService.getBySlug(slug, session?.user?.id);
    
    if (!organization) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      await organizationService.delete(organization.id, session!.user!.id);
      return createSuccessResponse({ success: true, message: 'Organization deleted successfully' });
    } catch (error) {
      return createErrorResponse(
        error instanceof Error ? error.message : 'Failed to delete organization',
        403
      );
    }
  }
);
