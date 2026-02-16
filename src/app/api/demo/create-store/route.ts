import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SubscriptionPlanTier, SubscriptionStatus, Role } from "@prisma/client";

export async function POST() {
  // Protect demo endpoint - only allow in non-production environments
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: "Demo endpoint not available in production" },
      { status: 403 }
    );
  }

  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  // Check if user already has a store via membership
  const existingMembership = await prisma.membership.findFirst({
    where: { userId },
    include: {
      organization: {
        include: { store: true },
      },
    },
  });

  if (existingMembership?.organization?.store) {
    return NextResponse.json({
      data: {
        id: existingMembership.organization.store.id,
        name: existingMembership.organization.store.name,
        slug: existingMembership.organization.store.slug,
      },
      message: "Store already exists",
    });
  }

  // Create org + store + membership in a transaction
  const result = await prisma.$transaction(async (tx) => {
    const slug = `store-${userId.slice(-8)}-${Date.now().toString(36)}`;

    const organization = await tx.organization.create({
      data: {
        name: `${session.user?.name || "My"} Organization`,
        slug: `org-${slug}`,
      },
    });

    await tx.membership.create({
      data: {
        userId,
        organizationId: organization.id,
        role: Role.OWNER,
      },
    });

    const store = await tx.store.create({
      data: {
        organizationId: organization.id,
        name: `${session.user?.name || "My"} Store`,
        slug,
        subdomain: slug,
        email: session.user?.email || "",
        currency: "BDT",
        timezone: "Asia/Dhaka",
        locale: "bn",
        subscriptionPlan: SubscriptionPlanTier.FREE,
        subscriptionStatus: SubscriptionStatus.TRIAL,
        productLimit: 10,
        orderLimit: 50,
      },
    });

    return store;
  });

  return NextResponse.json({
    data: {
      id: result.id,
      name: result.name,
      slug: result.slug,
    },
    message: "Store created successfully",
  });
}
