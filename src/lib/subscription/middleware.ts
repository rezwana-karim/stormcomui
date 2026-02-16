/**
 * Subscription Enforcement Middleware
 *
 * Provides API middleware to enforce subscription status and feature limits.
 * Blocks expired/suspended stores from write operations while allowing read-only access.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getEffectiveFeatureLimits } from './feature-enforcer';
import { canAccessStore, isReadOnlyAccess, isFullyBlocked } from './state-machine';
import type { SubscriptionWithPlan } from './types';

interface SubscriptionCheckResult {
  allowed: boolean;
  readOnly: boolean;
  blocked: boolean;
  message: string;
  subscription: SubscriptionWithPlan | null;
}

export async function checkSubscriptionAccess(
  storeId: string
): Promise<SubscriptionCheckResult> {
  const subscription = await prisma.subscription.findUnique({
    where: { storeId },
    include: {
      plan: {
        select: {
          id: true,
          name: true,
          slug: true,
          tier: true,
          monthlyPrice: true,
          yearlyPrice: true,
          maxProducts: true,
          maxStaff: true,
          storageLimitMb: true,
          maxOrders: true,
          posEnabled: true,
          accountingEnabled: true,
          customDomainEnabled: true,
          apiAccessEnabled: true,
          features: true,
          badge: true,
        },
      },
    },
  });

  if (!subscription) {
    return {
      allowed: true,
      readOnly: false,
      blocked: false,
      message: 'No subscription found — free tier access',
      subscription: null,
    };
  }

  const status = subscription.status;

  if (isFullyBlocked(status)) {
    return {
      allowed: false,
      readOnly: false,
      blocked: true,
      message: 'Store is suspended. Contact support for assistance.',
      subscription,
    };
  }

  if (isReadOnlyAccess(status)) {
    return {
      allowed: true,
      readOnly: true,
      blocked: false,
      message: 'Subscription expired. Store is in read-only mode. Renew to regain full access.',
      subscription,
    };
  }

  return {
    allowed: canAccessStore(status),
    readOnly: false,
    blocked: false,
    message: 'Active subscription',
    subscription,
  };
}

/**
 * API route middleware wrapper that enforces subscription status.
 * Blocks write operations for expired subscriptions (read-only mode).
 * Blocks all access for suspended stores.
 * 
 * SECURITY WARNING: This middleware reads storeId from x-store-id header.
 * This should ONLY be used in routes that:
 * 1. Independently verify store access via authenticated session
 * 2. Use the storeId only for lookup, not authorization
 * 
 * DO NOT use this for user-facing API routes without proper auth checks.
 * For user-facing routes, derive storeId from authenticated session instead.
 */
export function withSubscriptionCheck(
  handler: (request: NextRequest, context: { storeId: string; subscription: SubscriptionWithPlan | null }) => Promise<NextResponse>,
  options: { allowReadOnly?: boolean } = {}
) {
  return async (request: NextRequest) => {
    // SECURITY NOTE: x-store-id should be derived from authenticated session
    // in production routes. This is acceptable for internal/admin routes only.
    const storeId = request.headers.get('x-store-id');
    if (!storeId) {
      return NextResponse.json(
        { error: 'Store ID required' },
        { status: 400 }
      );
    }

    const check = await checkSubscriptionAccess(storeId);

    if (check.blocked) {
      return NextResponse.json(
        { error: check.message, code: 'STORE_SUSPENDED' },
        { status: 403 }
      );
    }

    if (check.readOnly && !options.allowReadOnly) {
      const method = request.method;
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        return NextResponse.json(
          { error: check.message, code: 'SUBSCRIPTION_EXPIRED' },
          { status: 402 }
        );
      }
    }

    if (!check.allowed) {
      return NextResponse.json(
        { error: 'Subscription required', code: 'NO_SUBSCRIPTION' },
        { status: 402 }
      );
    }

    return handler(request, { storeId, subscription: check.subscription });
  };
}

/**
 * Feature-gated middleware for specific capabilities.
 * Returns 402 if the feature is not available on the current plan.
 */
export function withFeatureGate(
  feature: 'posEnabled' | 'accountingEnabled' | 'customDomainEnabled' | 'apiAccessEnabled',
  handler: (request: NextRequest) => Promise<NextResponse>
) {
  return async (request: NextRequest) => {
    const storeId = request.headers.get('x-store-id');
    if (!storeId) {
      return NextResponse.json({ error: 'Store ID required' }, { status: 400 });
    }

    const subscription = await prisma.subscription.findUnique({
      where: { storeId },
      include: {
        plan: {
          select: {
            id: true,
            name: true,
            slug: true,
            tier: true,
            monthlyPrice: true,
            yearlyPrice: true,
            maxProducts: true,
            maxStaff: true,
            storageLimitMb: true,
            maxOrders: true,
            posEnabled: true,
            accountingEnabled: true,
            customDomainEnabled: true,
            apiAccessEnabled: true,
            features: true,
            badge: true,
          },
        },
      },
    });

    const limits = getEffectiveFeatureLimits(subscription);

    if (!limits[feature]) {
      return NextResponse.json(
        {
          error: `This feature requires a plan upgrade`,
          code: 'FEATURE_NOT_AVAILABLE',
          feature,
          currentPlan: subscription?.plan.name ?? 'Free',
        },
        { status: 402 }
      );
    }

    return handler(request);
  };
}
