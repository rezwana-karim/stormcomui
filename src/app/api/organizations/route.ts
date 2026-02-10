/**
 * Organizations API
 */

import { NextRequest } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { createSlug, ensureUniqueSlug } from "@/lib/multi-tenancy";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { apiHandler, createSuccessResponse } from "@/lib/api-middleware";

const createOrgSchema = z.object({
  name: z.string().min(2).max(50),
  slug: z.string().min(2).max(50).optional(),
});

export const POST = apiHandler(
  { permission: 'organizations:create' },
  async (request: NextRequest) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);

    const identifier = getClientIdentifier(request, session?.user?.id);
    const rateLimitResponse = await checkRateLimit(identifier, 5, 60000);
    if (rateLimitResponse) return rateLimitResponse;

    const body = await request.json();
    const { name, slug: providedSlug } = createOrgSchema.parse(body);

    const baseSlug = providedSlug || createSlug(name);
    const slug = await ensureUniqueSlug(baseSlug);

    const organization = await prisma.organization.create({
      data: {
        name,
        slug,
        memberships: { create: { userId: session!.user!.id, role: "OWNER" } },
      },
      include: { memberships: { where: { userId: session!.user!.id } } },
    });

    return createSuccessResponse(organization, 201);
  }
);

export const GET = apiHandler(
  { permission: 'organizations:read' },
  async (_request: NextRequest) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);

    const organizations = await prisma.organization.findMany({
      where: { memberships: { some: { userId: session!.user!.id } } },
      include: {
        memberships: { where: { userId: session!.user!.id }, select: { role: true } },
        _count: { select: { memberships: true } },
      },
    });

    return createSuccessResponse({ organizations });
  }
);

