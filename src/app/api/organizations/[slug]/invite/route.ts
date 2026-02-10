/**
 * API Route: Invite Team Member
 * POST /api/organizations/[slug]/invite
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth/next";
import { apiHandler, RouteContext, extractParams } from "@/lib/api-middleware";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getOrganizationBySlug, isAdminOrOwner } from "@/lib/multi-tenancy";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";

const inviteSchema = z.object({
  email: z.string().email().max(254), // RFC 5321 max email length
  role: z.enum(["ADMIN", "MEMBER", "VIEWER"]), // Explicitly prevent OWNER
});

export const POST = apiHandler({}, async (
  request: Request,
  context
) => {
  // Await params in Next.js 16+
  const params = await extractParams<{ slug: string }>(context as RouteContext<{ slug: string }>);
  const slug = params?.slug || '';

  // Rate limiting (custom - not using standard apiHandler)
  const session = await getServerSession(authOptions);
  const identifier = getClientIdentifier(request, session?.user?.id);
  const rateLimitResponse = await checkRateLimit(identifier, 10, 60000);
  if (rateLimitResponse) return rateLimitResponse;

  // Authentication and authorization checks handled by apiHandler
  // Get organization and check permissions
  const organization = await getOrganizationBySlug(slug, session?.user?.id || '');
  if (!organization) {
    return NextResponse.json(
      { error: "Organization not found" },
      { status: 404 }
    );
  }

  if (!isAdminOrOwner(organization, session?.user?.id || '')) {
    return NextResponse.json(
      { error: "Insufficient permissions" },
      { status: 403 }
    );
  }

  // Validate request body
  const body = await request.json();
  const { email, role } = inviteSchema.parse(body);

  // Check if user exists
  const invitedUser = await prisma.User.findUnique({
    where: { email },
  });

  if (!invitedUser) {
    return NextResponse.json(
      { error: "User not found. They need to sign up first." },
      { status: 404 }
    );
  }

  // Check if already a member
  const existingMembership = await prisma.Membership.findUnique({
    where: {
      userId_organizationId: {
        userId: invitedUser.id,
        organizationId: organization.id,
      },
    },
  });

  if (existingMembership) {
    return NextResponse.json(
      { error: "User is already a member" },
      { status: 409 }
    );
  }

  // Note: OWNER role is already prevented by schema validation
  // The inviteSchema only allows: ["ADMIN", "MEMBER", "VIEWER"]

  // Create membership
  const membership = await prisma.Membership.create({
    data: {
      userId: invitedUser.id,
      organizationId: organization.id,
      role,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
    },
  });

  // TODO: Send invitation email via Resend

  return NextResponse.json(membership, { status: 201 });
});
