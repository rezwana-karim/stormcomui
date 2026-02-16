/**
 * Customers Export API Route
 * 
 * Exports customers as CSV file
 * 
 * @module app/api/customers/export/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { apiHandler } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

export const dynamic = 'force-dynamic';

const QuerySchema = z.object({
  storeId: cuidSchema,
});

/**
 * GET /api/customers/export
 * 
 * Export customers as CSV
 */
export const GET = apiHandler(
  { permission: 'customers:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    const { storeId: validatedStoreId } = QuerySchema.parse({ storeId });

    // Fetch customers for the store
    const customers = await prisma.customer.findMany({
      where: {
        storeId: validatedStoreId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Generate CSV content
    const csvHeaders = [
      'ID',
      'Email',
      'First Name',
      'Last Name',
      'Phone',
      'Total Orders',
      'Total Spent',
      'Last Order Date',
      'Accepts Marketing',
      'Created At',
    ];

    const csvRows = customers.map((customer) => {
      const lastOrderDate = customer.lastOrderAt
        ? new Date(customer.lastOrderAt).toISOString().split('T')[0]
        : '';

      return [
        customer.id,
        customer.email,
        customer.firstName,
        customer.lastName,
        customer.phone || '',
        customer.totalOrders.toString(),
        customer.totalSpent.toFixed(2),
        lastOrderDate,
        customer.acceptsMarketing ? 'Yes' : 'No',
        new Date(customer.createdAt).toISOString().split('T')[0],
      ];
    });

    // Escape CSV values
    const escapeCSV = (value: string) => {
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    const csvContent = [
      csvHeaders.join(','),
      ...csvRows.map((row) => row.map(escapeCSV).join(',')),
    ].join('\n');

    // Return CSV file
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="customers-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });
  }
);

