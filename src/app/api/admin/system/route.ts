/**
 * Admin System Settings API
 * 
 * Get and update system-wide settings (admin only).
 */

import { NextRequest, NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-middleware';
import { z } from 'zod';

const systemSettingsSchema = z.object({
  maintenanceMode: z.boolean().optional(),
  signupEnabled: z.boolean().optional(),
  emailVerificationRequired: z.boolean().optional(),
  maxUploadSize: z.number().positive().optional(), // MB
  sessionTimeout: z.number().positive().optional(), // minutes
  rateLimit: z.object({
    enabled: z.boolean(),
    requestsPerMinute: z.number().positive(),
  }).optional(),
  features: z.object({
    reviews: z.boolean().optional(),
    wishlist: z.boolean().optional(),
    guestCheckout: z.boolean().optional(),
    subscriptions: z.boolean().optional(),
  }).optional(),
  smtp: z.object({
    host: z.string().optional(),
    port: z.number().optional(),
    username: z.string().optional(),
    secure: z.boolean().optional(),
  }).optional(),
});

/**
 * GET /api/admin/system
 * Get system settings
 */
export const GET = apiHandler({}, async () => {
  // Mock system settings
  const settings = {
    maintenanceMode: false,
    signupEnabled: true,
    emailVerificationRequired: true,
    maxUploadSize: 10, // MB
    sessionTimeout: 60, // minutes
    rateLimit: {
      enabled: true,
      requestsPerMinute: 100,
    },
      features: {
        reviews: true,
        wishlist: true,
        guestCheckout: true,
        subscriptions: true,
      },
      smtp: {
      host: 'smtp.example.com',
      port: 587,
      username: 'noreply@example.com',
      secure: true,
    },
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    updatedAt: new Date().toISOString(),
  };

  return NextResponse.json({ settings }, { status: 200 });
});

/**
 * PATCH /api/admin/system
 * Update system settings
 */
export const PATCH = apiHandler({}, async (request: NextRequest) => {
  const body = await request.json();
  const data = systemSettingsSchema.parse(body);

  // Mock system settings update
  const updatedSettings = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  console.log('System settings updated (mock):', updatedSettings);

  return NextResponse.json({ 
    settings: updatedSettings, 
    message: 'System settings updated successfully' 
  }, { status: 200 });
});

