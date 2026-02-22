/**
 * Store Payment Methods API (Public)
 * Returns available payment methods for a specific store based on its PaymentConfiguration
 * Used by checkout to dynamically show only enabled payment gateways
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const store = await prisma.store.findUnique({
      where: { slug },
      select: {
        id: true,
        organizationId: true,
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    // Fetch active payment configurations for this store's organization
    const paymentConfigs = await prisma.paymentConfiguration.findMany({
      where: {
        organizationId: store.organizationId,
        isActive: true,
      },
      select: {
        gateway: true,
        isTestMode: true,
      },
    });

    const enabledGateways = new Set(paymentConfigs.map((c) => c.gateway));

    // Build payment methods list - COD is always available
    const methods: {
      id: string;
      label: string;
      description: string;
      icon: string;
      available: boolean;
      gateway: string | null;
    }[] = [
      {
        id: 'CASH_ON_DELIVERY',
        label: 'Cash on Delivery',
        description: 'Pay when you receive your order',
        icon: 'banknote',
        available: true,
        gateway: null,
      },
    ];

    // Only add SSLCommerz if the store owner has enabled it
    if (enabledGateways.has('SSLCOMMERZ')) {
      methods.push({
        id: 'CREDIT_CARD',
        label: 'Credit/Debit Card (SSLCommerz)',
        description: 'Visa, Mastercard, Amex, bKash, Nagad & more',
        icon: 'credit-card',
        available: true,
        gateway: 'SSLCOMMERZ',
      });
    }

    if (enabledGateways.has('BKASH')) {
      methods.push({
        id: 'MOBILE_BANKING',
        label: 'bKash',
        description: 'Pay with bKash mobile banking',
        icon: 'smartphone',
        available: true,
        gateway: 'BKASH',
      });
    }

    if (enabledGateways.has('NAGAD')) {
      methods.push({
        id: 'NAGAD',
        label: 'Nagad',
        description: 'Pay with Nagad',
        icon: 'smartphone',
        available: true,
        gateway: 'NAGAD',
      });
    }

    if (enabledGateways.has('STRIPE')) {
      methods.push({
        id: 'STRIPE',
        label: 'Pay with Card (Stripe)',
        description: 'International card payments',
        icon: 'credit-card',
        available: true,
        gateway: 'STRIPE',
      });
    }

    return NextResponse.json({ methods });
  } catch (error) {
    console.error('[Payment Methods GET]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
