/**
 * Email Sending API
 * 
 * POST /api/emails/send - Send transactional emails
 * 
 * @module api/emails/send
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

const sendEmailSchema = z.object({
  to: z.string().email(),
  subject: z.string().min(1),
  body: z.string().min(1),
  type: z.enum(['order_confirmation', 'shipping_notification', 'password_reset', 'custom']).optional(),
  orderId: z.string().optional(),
});

export const POST = apiHandler(
  { permission: 'emails:send' },
  async (request: NextRequest) => {
    const body = await request.json();
    const { to, subject, body: emailBody, type, orderId } = sendEmailSchema.parse(body);

    // In production, integrate with email service (Resend, SendGrid, etc.)
    // For now, log the email details
    console.log('Email sent:', {
      to,
      subject,
      type,
      orderId,
      bodyLength: emailBody.length,
    });

    // Mock successful email send
    return createSuccessResponse({
      message: 'Email sent successfully',
      data: {
        id: `email_${Date.now()}`,
        to,
        subject,
        type: type || 'custom',
        status: 'sent',
        sentAt: new Date().toISOString(),
      },
    });
  }
);

