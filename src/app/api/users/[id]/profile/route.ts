/**
 * User Profile API
 * 
 * Get and update user profile information.
 */

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const getUserQuerySchema = z.object({
  userId: cuidSchema,
});

const profileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  avatar: z.string().url().optional(),
  bio: z.string().max(500).optional(),
  phone: z.string().optional(),
  timezone: z.string().optional(),
  language: z.enum(['en', 'es', 'fr', 'de', 'zh', 'ja']).optional(),
  notifications: z.object({
    email: z.boolean().optional(),
    push: z.boolean().optional(),
    sms: z.boolean().optional(),
  }).optional(),
});

export const GET = apiHandler(
  {},
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { userId } = getUserQuerySchema.parse({ userId: params.id });
    
    const session = await getServerSession(authOptions);
    if (session?.user?.id !== userId) {
      return createErrorResponse('Forbidden - You can only view your own profile', 403);
    }

    const profile = {
      id: userId,
      name: 'John Doe',
      email: session.user.email,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`,
      bio: 'Product Manager passionate about building great e-commerce experiences',
      phone: '+1 (555) 123-4567',
      timezone: 'America/New_York',
      language: 'en' as const,
      notifications: { email: true, push: true, sms: false },
      createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return createSuccessResponse({ profile });
  }
);

export const PATCH = apiHandler(
  {},
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { userId } = getUserQuerySchema.parse({ userId: params.id });
    
    const session = await getServerSession(authOptions);
    if (session?.user?.id !== userId) {
      return createErrorResponse('Forbidden - You can only update your own profile', 403);
    }

    const body = await request.json();
    const data = profileSchema.parse(body);

    const updatedProfile = {
      id: userId,
      ...data,
      updatedAt: new Date().toISOString(),
    };

    console.log('Profile updated (mock):', updatedProfile);

    return createSuccessResponse({ profile: updatedProfile, message: 'Profile updated successfully' });
  }
);
