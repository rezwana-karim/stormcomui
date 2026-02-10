/**
 * Email Templates API
 * 
 * GET /api/emails/templates - List email templates
 * POST /api/emails/templates - Create email template
 * 
 * @module api/emails/templates
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

const createTemplateSchema = z.object({
  name: z.string().min(1),
  subject: z.string().min(1),
  body: z.string().min(1),
  type: z.enum(['order_confirmation', 'shipping_notification', 'password_reset', 'newsletter', 'custom']),
});

// Mock templates database
const mockTemplates = [
  {
    id: 'tpl_1',
    name: 'Order Confirmation',
    subject: 'Order Confirmed - {{orderNumber}}',
    body: 'Thank you for your order {{orderNumber}}...',
    type: 'order_confirmation',
    createdAt: '2024-11-20T10:00:00Z',
  },
  {
    id: 'tpl_2',
    name: 'Shipping Notification',
    subject: 'Your order is on its way!',
    body: 'Your order {{orderNumber}} has been shipped...',
    type: 'shipping_notification',
    createdAt: '2024-11-20T10:00:00Z',
  },
];

export const GET = apiHandler(
  { permission: 'emails:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    let templates = mockTemplates;
    if (type) {
      templates = templates.filter((t) => t.type === type);
    }

    return createSuccessResponse({
      data: templates,
      meta: {
        total: templates.length,
      },
    });
  }
);

export const POST = apiHandler(
  { permission: 'emails:create' },
  async (request: NextRequest) => {
    const body = await request.json();
    const data = createTemplateSchema.parse(body);

    const template = {
      id: `tpl_${Date.now()}`,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return createSuccessResponse(
      {
        message: 'Email template created',
        data: template,
      },
      201
    );
  }
);

