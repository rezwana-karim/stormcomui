import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const subscribeSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  source: z.string().optional().default("storefront_footer"),
});

/**
 * POST /api/storefront/[slug]/newsletter
 * Public endpoint — allows visitors to subscribe to a store's newsletter.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;

    // Resolve the store by slug
    const store = await prisma.store.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!store) {
      return NextResponse.json(
        { error: "Store not found" },
        { status: 404 },
      );
    }

    // Parse & validate body
    const body = await request.json();
    const result = subscribeSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const { email, source } = result.data;

    // Upsert: reactivate if previously unsubscribed, or create new
    await prisma.newsletterSubscriber.upsert({
      where: {
        storeId_email: {
          storeId: store.id,
          email: email.toLowerCase().trim(),
        },
      },
      update: {
        status: "active",
        source,
        updatedAt: new Date(),
      },
      create: {
        storeId: store.id,
        email: email.toLowerCase().trim(),
        source,
        status: "active",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Newsletter Subscribe Error]", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

/**
 * GET /api/storefront/[slug]/newsletter/count
 * Optional: returns subscriber count (only for authenticated store owners)
 */
