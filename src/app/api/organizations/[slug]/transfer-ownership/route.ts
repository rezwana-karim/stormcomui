/**
 * Organization Transfer Ownership API
 * POST /api/organizations/[slug]/transfer-ownership - Transfer ownership to another member
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { 
  apiHandler, 
  RouteContext, 
  extractParams, 
  createSuccessResponse, 
  createErrorResponse,
} from '@/lib/api-middleware';
import { organizationService } from '@/lib/services/organization.service';

const TransferOwnershipSchema = z.object({
  newOwnerId: z.string().min(1, 'New owner ID is required'),
});

export const POST = apiHandler(
  { permission: 'org:delete' }, // Only OWNER can transfer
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

    // Parse body
    const body = await request.json();
    const { newOwnerId } = TransferOwnershipSchema.parse(body);

    try {
      await organizationService.transferOwnership(
        organization.id,
        newOwnerId,
        session!.user!.id
      );
      
      return createSuccessResponse({ 
        success: true, 
        message: 'Ownership transferred successfully' 
      });
    } catch (error) {
      return createErrorResponse(
        error instanceof Error ? error.message : 'Failed to transfer ownership',
        403
      );
    }
  }
);
