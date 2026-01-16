// src/app/api/admin/payments/bkash/route.ts
// Admin API for bKash Payment Management
// GET /api/admin/payments/bkash - List all bKash payments with stats

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'payments:read' },
  async (request: NextRequest) => {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const status = searchParams.get('status');
    const storeId = searchParams.get('storeId');
    const search = searchParams.get('search');

    const skip = (page - 1) * limit;

    // Build filter conditions
    const where: Record<string, unknown> = {
      provider: 'BKASH',
    };

    if (storeId) {
      where.order = { storeId };
    }

    if (status) {
      where.status = status.toUpperCase();
    }

    if (search) {
      where.OR = [
        { bkashPaymentId: { contains: search, mode: 'insensitive' } },
        { order: { orderNumber: { contains: search, mode: 'insensitive' } } },
        { order: { customerEmail: { contains: search, mode: 'insensitive' } } },
      ];
    }

    // Fetch payments with order details
    const [payments, totalCount] = await Promise.all([
      prisma.paymentAttempt.findMany({
        where,
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              customerEmail: true,
              status: true,
              totalAmount: true,
              store: {
                select: { name: true, slug: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.paymentAttempt.count({ where }),
    ]);

    // Calculate stats
    const stats = await prisma.paymentAttempt.groupBy({
      by: ['status'],
      where: { provider: 'BKASH', ...(storeId ? { order: { storeId } } : {}) },
      _count: true,
      _sum: { amount: true },
    });

    interface StatItem { count: number; amount: number }
    const statsMap: Record<string, StatItem> = {};
    for (const stat of stats) {
      statsMap[stat.status] = {
        count: stat._count,
        amount: stat._sum.amount || 0,
      };
    }

    const statsValues = Object.values(statsMap);
    let totalTransactions = 0;
    let totalAmount = 0;
    for (const s of statsValues) {
      totalTransactions += s.count;
      totalAmount += s.amount;
    }
    const successfulTransactions = statsMap['SUCCEEDED']?.count || 0;
    const failedTransactions = statsMap['FAILED']?.count || 0;
    const pendingTransactions = statsMap['PENDING']?.count || 0;
    const successRate = totalTransactions > 0 
      ? (successfulTransactions / totalTransactions) * 100 
      : 0;

    // Parse metadata for each payment
    const formattedPayments = payments.map((payment: typeof payments[number]) => ({
      ...payment,
      metadata: payment.metadata ? JSON.parse(payment.metadata as string) : null,
    }));

    return createSuccessResponse({
      payments: formattedPayments,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
      stats: {
        totalTransactions,
        successfulTransactions,
        failedTransactions,
        pendingTransactions,
        totalAmount,
        successRate,
      },
    });
  }
);
