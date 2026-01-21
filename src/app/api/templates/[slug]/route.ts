/**
 * Template Details API
 * 
 * GET /api/templates/[slug] - Get template details by slug
 * 
 * Uses static template data from lib/templates.
 */

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getTemplateBySlug } from '@/lib/templates/templates';

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(
  request: NextRequest,
  props: RouteContext
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { slug } = await props.params;

    if (!slug) {
      return Response.json(
        { error: 'Template slug is required' },
        { status: 400 }
      );
    }

    // Get from static data
    const staticTemplate = getTemplateBySlug(slug);

    if (!staticTemplate) {
      return Response.json(
        { error: 'Template not found' },
        { status: 404 }
      );
    }

    return Response.json({
      template: {
        ...staticTemplate,
        id: `static-${slug}`,
        usageCount: 0,
        rating: 4.5,
        reviewCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      source: 'static',
    });
  } catch (error) {
    console.error('Error fetching template:', error);
    return Response.json(
      { error: 'Failed to fetch template' },
      { status: 500 }
    );
  }
}
