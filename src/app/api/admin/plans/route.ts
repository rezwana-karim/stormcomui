/**
 * GET /api/admin/plans
 * Superadmin: List all subscription plans (including inactive/deleted).
 *
 * POST /api/admin/plans
 * Superadmin: Create a new subscription plan.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

async function requireSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, isSuperAdmin: true },
  });

  return user?.isSuperAdmin ? user : null;
}

export async function GET(request: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const includeDeleted = searchParams.get('includeDeleted') === 'true';

  try {
    const plans = await prisma.subscriptionPlanModel.findMany({
      where: includeDeleted ? {} : { deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });

    return NextResponse.json({ plans });
  } catch (e) {
    console.error('[admin/plans] GET error:', e);
    return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 });
  }
}

const createPlanSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  tier: z.enum(['FREE', 'BASIC', 'PRO', 'ENTERPRISE', 'CUSTOM']),
  description: z.string().nullish(),
  monthlyPrice: z.number().min(0),
  yearlyPrice: z.number().min(0),
  maxProducts: z.number().int().min(-1).default(10),
  maxStaff: z.number().int().min(-1).default(1),
  storageLimitMb: z.number().int().min(0).default(100),
  maxOrders: z.number().int().min(-1).default(50),
  trialDays: z.number().int().min(0).default(14),
  gracePeriodDays: z.number().int().min(0).default(3),
  posEnabled: z.boolean().default(false),
  accountingEnabled: z.boolean().default(false),
  customDomainEnabled: z.boolean().default(false),
  apiAccessEnabled: z.boolean().default(false),
  dedicatedSupport: z.boolean().default(false),
  features: z.string().nullish(),
  badge: z.string().nullish(),
  isActive: z.boolean().default(true),
  isPublic: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export async function POST(request: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = createPlanSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request', details: parsed.error.issues }, { status: 400 });
  }

  const existing = await prisma.subscriptionPlanModel.findUnique({
    where: { slug: parsed.data.slug },
  });

  if (existing) {
    return NextResponse.json({ error: 'A plan with this slug already exists' }, { status: 409 });
  }

  try {
    const plan = await prisma.subscriptionPlanModel.create({
      data: parsed.data,
    });

    return NextResponse.json({ plan, message: 'Plan created successfully' }, { status: 201 });
  } catch (e) {
    console.error('[admin/plans] POST error:', e);
    return NextResponse.json({ error: 'Failed to create plan' }, { status: 500 });
  }
}
