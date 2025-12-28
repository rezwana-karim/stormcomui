/**
 * Organization Leave API
 * POST /api/organizations/[slug]/leave - Leave organization
 */

import { NextRequest } from 'next/server';
import { 
  apiHandler, 
  RouteContext, 
  extractParams, 
  createSuccessResponse, 
  createErrorResponse,
} from '@/lib/api-middleware';
import { organizationService } from '@/lib/services/organization.service';

export const POST = apiHandler(
  { permission: 'org:read' }, // Any member can leave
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
      await organizationService.leaveOrganization(organization.id, session!.user!.id);
      return createSuccessResponse({ 
        success: true, 
        message: 'You have left the organization' 
      });
    } catch (error) {
      return createErrorResponse(
        error instanceof Error ? error.message : 'Failed to leave organization',
        403
      );
    }
  }
);
