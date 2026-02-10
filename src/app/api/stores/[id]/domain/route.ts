/**
 * Store Domain Management API
 * 
 * Endpoints for managing store subdomain and custom domain configurations.
 * Integrates with Vercel Domains API for automatic DNS provisioning.
 * 
 * GET /api/stores/[id]/domain - Get domain status
 * POST /api/stores/[id]/domain - Add/update custom domain
 * DELETE /api/stores/[id]/domain - Remove custom domain
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import prisma from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const storeIdSchema = z.object({
  storeId: cuidSchema,
});

const addDomainSchema = z.object({
  customDomain: z
    .string()
    .min(4, 'Domain must be at least 4 characters')
    .max(253, 'Domain too long')
    .regex(
      /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/i,
      'Invalid domain format'
    )
    .transform((v) => v.toLowerCase()),
});

// Environment variables for Vercel API (optional)
const VERCEL_API_TOKEN = process.env.VERCEL_API_TOKEN;
const VERCEL_PROJECT_ID = process.env.VERCEL_PROJECT_ID;
const VERCEL_TEAM_ID = process.env.VERCEL_TEAM_ID;
const VERCEL_API_BASE = 'https://api.vercel.com';

// Platform domain for subdomain URL construction
const PLATFORM_DOMAIN = process.env.NEXT_PUBLIC_APP_DOMAIN || 'codestormhub.live';

interface VercelDomainResponse {
  name: string;
  verified: boolean;
  verification?: Array<{
    type: string;
    domain: string;
    value: string;
    reason: string;
  }>;
  error?: { code: string; message: string };
}

/**
 * GET /api/stores/[id]/domain
 * Get current domain configuration and verification status
 */
export const GET = apiHandler(
  { permission: 'stores:read' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = storeIdSchema.parse({ storeId: params.id });

    const store = await prisma.Store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        slug: true,
        subdomain: true,
        customDomain: true,
      },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    // Build subdomain URL
    const subdomainUrl = store.subdomain
      ? `https://${store.subdomain}.${PLATFORM_DOMAIN}`
      : null;

    // Build custom domain URL
    const customDomainUrl = store.customDomain
      ? `https://${store.customDomain}`
      : null;

    // Check Vercel verification status if custom domain is set and Vercel API is configured
    let verificationStatus = null;
    if (store.customDomain && VERCEL_API_TOKEN && VERCEL_PROJECT_ID) {
      try {
        const teamQuery = VERCEL_TEAM_ID ? `?teamId=${VERCEL_TEAM_ID}` : '';
        const response = await fetch(
          `${VERCEL_API_BASE}/v9/projects/${VERCEL_PROJECT_ID}/domains/${store.customDomain}${teamQuery}`,
          {
            headers: { Authorization: `Bearer ${VERCEL_API_TOKEN}` },
          }
        );

        if (response.ok) {
          const data: VercelDomainResponse = await response.json();
          verificationStatus = {
            verified: data.verified ?? false,
            verification: data.verification,
          };
        }
      } catch (err) {
        console.error('[domain] Vercel API error:', err);
        // Continue without Vercel status
      }
    }

    return createSuccessResponse({
      data: {
        storeId: store.id,
        storeName: store.name,
        slug: store.slug,
        subdomain: store.subdomain,
        subdomainUrl,
        customDomain: store.customDomain,
        customDomainUrl,
        platformDomain: PLATFORM_DOMAIN,
        verificationStatus,
        dnsInstructions: store.customDomain
          ? {
              aRecord: {
                type: 'A',
                name: '@',
                value: '76.76.21.21',
                description: 'Point your root domain to Vercel',
              },
              cnameRecord: {
                type: 'CNAME',
                name: 'www',
                value: 'cname.vercel-dns.com',
                description: 'Point www to Vercel',
              },
            }
          : null,
      },
    });
  }
);

/**
 * POST /api/stores/[id]/domain
 * Add or update custom domain
 */
export const POST = apiHandler(
  { permission: 'stores:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = storeIdSchema.parse({ storeId: params.id });

    const body = await request.json();
    const { customDomain } = addDomainSchema.parse(body);

    // Check if store exists
    const store = await prisma.Store.findUnique({
      where: { id: storeId },
      select: { id: true, customDomain: true },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    // Check if domain is already used by another store
    const existingStore = await prisma.Store.findFirst({
      where: {
        customDomain: customDomain,
        id: { not: storeId },
        deletedAt: null,
      },
    });

    if (existingStore) {
      return createErrorResponse('This domain is already in use by another store', 409);
    }

    // Add domain to Vercel if API is configured
    let vercelResponse: VercelDomainResponse | null = null;
    if (VERCEL_API_TOKEN && VERCEL_PROJECT_ID) {
      try {
        const teamQuery = VERCEL_TEAM_ID ? `?teamId=${VERCEL_TEAM_ID}` : '';
        const response = await fetch(
          `${VERCEL_API_BASE}/v10/projects/${VERCEL_PROJECT_ID}/domains${teamQuery}`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${VERCEL_API_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name: customDomain }),
          }
        );

        vercelResponse = await response.json();

        if (!response.ok && vercelResponse?.error?.code !== 'domain_already_in_use') {
          return createErrorResponse(
            vercelResponse?.error?.message || 'Failed to add domain to Vercel',
            response.status
          );
        }
      } catch (err) {
        console.error('[domain] Vercel API error:', err);
        // Continue without Vercel - domain can be added manually
      }
    }

    // Update store with custom domain
    await prisma.Store.update({
      where: { id: storeId },
      data: { customDomain },
    });

    return createSuccessResponse({
      data: {
        customDomain,
        verified: vercelResponse?.verified ?? false,
        verification: vercelResponse?.verification,
        message: 'Custom domain added successfully',
        dnsInstructions: {
          aRecord: {
            type: 'A',
            name: '@',
            value: '76.76.21.21',
            description: 'Point your root domain to Vercel',
          },
          cnameRecord: {
            type: 'CNAME',
            name: 'www',
            value: 'cname.vercel-dns.com',
            description: 'Point www to Vercel',
          },
          txtVerification: vercelResponse?.verification?.find((v) => v.type === 'TXT'),
        },
      },
      message: 'Custom domain added. Please configure DNS records as shown.',
    });
  }
);

/**
 * DELETE /api/stores/[id]/domain
 * Remove custom domain
 */
export const DELETE = apiHandler(
  { permission: 'stores:update' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = storeIdSchema.parse({ storeId: params.id });

    const store = await prisma.Store.findUnique({
      where: { id: storeId },
      select: { id: true, customDomain: true },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    if (!store.customDomain) {
      return createErrorResponse('No custom domain configured', 400);
    }

    // Remove from Vercel if API is configured
    if (VERCEL_API_TOKEN && VERCEL_PROJECT_ID) {
      try {
        const teamQuery = VERCEL_TEAM_ID ? `?teamId=${VERCEL_TEAM_ID}` : '';
        await fetch(
          `${VERCEL_API_BASE}/v9/projects/${VERCEL_PROJECT_ID}/domains/${store.customDomain}${teamQuery}`,
          {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${VERCEL_API_TOKEN}` },
          }
        );
      } catch (err) {
        console.error('[domain] Vercel API error:', err);
        // Continue - domain can be removed manually from Vercel
      }
    }

    // Update store to remove custom domain
    await prisma.Store.update({
      where: { id: storeId },
      data: { customDomain: null },
    });

    return createSuccessResponse({
      message: 'Custom domain removed successfully',
    });
  }
);
