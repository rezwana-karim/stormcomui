/**
 * Admin Reports API
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

const generateReportSchema = z.object({
  type: z.enum(['sales', 'users', 'products', 'revenue', 'custom']),
  format: z.enum(['pdf', 'csv', 'xlsx', 'json']),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  filters: z.record(z.string(), z.unknown()).optional(),
});

export const GET = apiHandler(
  { permission: 'admin:reports:read' },
  async (_request: NextRequest) => {
    const reports = [
      {
        id: 'report_1',
        name: 'Monthly Sales Report',
        type: 'sales',
        format: 'pdf',
        status: 'completed',
        generatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        fileSize: '2.4 MB',
        downloadUrl: '/api/admin/reports/report_1/download',
      },
      {
        id: 'report_2',
        name: 'User Growth Analysis',
        type: 'users',
        format: 'xlsx',
        status: 'completed',
        generatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        fileSize: '1.8 MB',
        downloadUrl: '/api/admin/reports/report_2/download',
      },
      {
        id: 'report_3',
        name: 'Product Performance',
        type: 'products',
        format: 'csv',
        status: 'processing',
        generatedAt: new Date().toISOString(),
        fileSize: null,
        downloadUrl: null,
      },
    ];

    return createSuccessResponse({ reports });
  }
);

export const POST = apiHandler(
  { permission: 'admin:reports:create' },
  async (request: NextRequest) => {
    const body = await request.json();
    const data = generateReportSchema.parse(body);

    const report = {
      id: `report_${Date.now()}`,
      ...data,
      status: 'processing',
      generatedAt: new Date().toISOString(),
      fileSize: null,
      downloadUrl: null,
    };

    return createSuccessResponse({ report }, 201);
  }
);

