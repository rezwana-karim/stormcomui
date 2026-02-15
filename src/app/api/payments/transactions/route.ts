/**
 * Payment Transactions API
 * Fetch payment transactions for the store owner dashboard
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const status = searchParams.get('status');
    const gateway = searchParams.get('gateway');
    const search = searchParams.get('search');

    // Get user's stores
    const userStores = await prisma.store.findMany({
      where: {
        organization: {
          memberships: {
            some: {
              userId: session.user.id,
              role: { in: ['OWNER', 'ADMIN'] },
            },
          },
        },
      },
      select: { id: true },
    });

    if (userStores.length === 0) {
      return NextResponse.json({
        transactions: [],
        stats: {
          totalTransactions: 0,
          totalRevenue: 0,
          successRate: 0,
          averageOrderValue: 0,
          pendingAmount: 0,
          refundedAmount: 0,
        },
        total: 0,
      });
    }

    const storeIds = userStores.map((s) => s.id);

    // Build where clause
    const where: Record<string, unknown> = {
      order: {
        storeId: { in: storeIds },
      },
    };

    if (status && status !== 'all') {
      where.status = status;
    }

    if (gateway && gateway !== 'all') {
      where.gateway = gateway;
    }

    if (search) {
      where.OR = [
        { order: { orderNumber: { contains: search, mode: 'insensitive' } } },
        { order: { customerEmail: { contains: search, mode: 'insensitive' } } },
        { gatewayTransactionId: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Fetch transactions with pagination
    const [transactions, total] = await Promise.all([
      prisma.paymentAttempt.findMany({
        where,
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              customerEmail: true,
              customerName: true,
              totalAmount: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.paymentAttempt.count({ where }),
    ]);

    // Calculate stats
    const allPayments = await prisma.paymentAttempt.findMany({
      where: {
        order: { storeId: { in: storeIds } },
      },
      select: {
        status: true,
        amount: true,
      },
    });

    const completedPayments = allPayments.filter((p) => p.status === 'SUCCEEDED');
    const pendingPayments = allPayments.filter((p) => p.status === 'PENDING');
    const refundedPayments = allPayments.filter((p) => p.status === 'REFUNDED');

    const stats = {
      totalTransactions: allPayments.length,
      totalRevenue: completedPayments.reduce((sum, p) => sum + (p.amount || 0), 0),
      successRate: allPayments.length > 0 
        ? (completedPayments.length / allPayments.length) * 100 
        : 0,
      averageOrderValue: completedPayments.length > 0
        ? completedPayments.reduce((sum, p) => sum + (p.amount || 0), 0) / completedPayments.length
        : 0,
      pendingAmount: pendingPayments.reduce((sum, p) => sum + (p.amount || 0), 0),
      refundedAmount: refundedPayments.reduce((sum, p) => sum + (p.amount || 0), 0),
    };

    // Format transactions for response
    const formattedTransactions = transactions.map((txn) => {
      // Parse metadata safely
      let metadata: Record<string, unknown> = {};
      if (txn.metadata) {
        try {
          metadata = typeof txn.metadata === 'string' 
            ? JSON.parse(txn.metadata) 
            : (txn.metadata as Record<string, unknown>);
        } catch {
          metadata = {};
        }
      }

      return {
        id: txn.id,
        orderId: txn.orderId,
        orderNumber: txn.order?.orderNumber || 'N/A',
        amount: txn.amount || txn.order?.totalAmount || 0,
        currency: txn.currency || 'BDT',
        status: txn.status,
        gateway: txn.gateway,
        gatewayTransactionId: txn.sslcommerzTransactionId || txn.stripePaymentIntentId || txn.bkashPaymentId || txn.nagadPaymentId,
        cardType: metadata.card_type as string | undefined,
        cardBrand: metadata.card_brand as string | undefined,
        customerEmail: txn.order?.customerEmail,
        customerName: txn.order?.customerName,
        createdAt: txn.createdAt.toISOString(),
        metadata,
      };
    });

    return NextResponse.json({
      transactions: formattedTransactions,
      stats,
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
}
