// src/app/api/stores/[id]/bkash-settings/route.ts
// bKash Settings API - Manage store-specific bKash credentials
// GET: Get current settings (masked)
// PUT: Update settings

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { encrypt, decrypt, maskSecret } from '@/lib/encryption';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { bkashService } from '@/lib/services/bkash.service';

// Validation schema for updating bKash settings
const UpdateBkashSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  appKey: z.string().min(1, 'App Key is required').optional(),
  appSecret: z.string().min(1, 'App Secret is required').optional(),
  username: z.string().min(1, 'Username is required').optional(),
  password: z.string().min(1, 'Password is required').optional(),
  sandboxMode: z.boolean().optional(),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET: Get current bKash settings (credentials are masked)
export const GET = apiHandler(
  { permission: 'store:settings:read' },
  async (request: NextRequest, context) => {
    const { id: storeId } = await (context as RouteContext).params;

    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        bkashEnabled: true,
        bkashAppKey: true,
        bkashAppSecret: true,
        bkashUsername: true,
        bkashPassword: true,
        bkashSandboxMode: true,
        bkashConfiguredAt: true,
      },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    // Check if store has its own credentials configured
    const hasOwnCredentials = !!(
      store.bkashAppKey &&
      store.bkashAppSecret &&
      store.bkashUsername &&
      store.bkashPassword
    );

    // Check if platform-level bKash is configured
    const platformConfigured = bkashService.isConfigured();

    return createSuccessResponse({
      storeId: store.id,
      storeName: store.name,
      enabled: store.bkashEnabled,
      sandboxMode: store.bkashSandboxMode,
      configuredAt: store.bkashConfiguredAt,
      hasOwnCredentials,
      platformConfigured,
      // Masked credentials (show last 4 chars only)
      credentials: hasOwnCredentials ? {
        appKey: maskSecret(store.bkashAppKey ? decrypt(store.bkashAppKey) : null),
        appSecret: maskSecret(store.bkashAppSecret ? decrypt(store.bkashAppSecret) : null),
        username: maskSecret(store.bkashUsername ? decrypt(store.bkashUsername) : null),
        password: maskSecret(store.bkashPassword ? decrypt(store.bkashPassword) : null),
      } : null,
      // Effective configuration source
      effectiveSource: hasOwnCredentials ? 'store' : (platformConfigured ? 'platform' : 'none'),
    });
  }
);

// PUT: Update bKash settings
export const PUT = apiHandler(
  { permission: 'store:settings:write' },
  async (request: NextRequest, context) => {
    const { id: storeId } = await (context as RouteContext).params;

    // Verify store exists
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true, name: true },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    const body = await request.json();
    const validatedData = UpdateBkashSettingsSchema.parse(body);

    // Build update data
    const updateData: {
      bkashEnabled?: boolean;
      bkashAppKey?: string | null;
      bkashAppSecret?: string | null;
      bkashUsername?: string | null;
      bkashPassword?: string | null;
      bkashSandboxMode?: boolean;
      bkashConfiguredAt?: Date | null;
    } = {};

    if (validatedData.enabled !== undefined) {
      updateData.bkashEnabled = validatedData.enabled;
    }

    if (validatedData.sandboxMode !== undefined) {
      updateData.bkashSandboxMode = validatedData.sandboxMode;
    }

    // Encrypt credentials if provided
    if (validatedData.appKey) {
      updateData.bkashAppKey = encrypt(validatedData.appKey);
    }
    if (validatedData.appSecret) {
      updateData.bkashAppSecret = encrypt(validatedData.appSecret);
    }
    if (validatedData.username) {
      updateData.bkashUsername = encrypt(validatedData.username);
    }
    if (validatedData.password) {
      updateData.bkashPassword = encrypt(validatedData.password);
    }

    // Set configured timestamp if credentials are being set
    if (validatedData.appKey || validatedData.appSecret || validatedData.username || validatedData.password) {
      updateData.bkashConfiguredAt = new Date();
    }

    // Update store
    const updatedStore = await prisma.store.update({
      where: { id: storeId },
      data: updateData,
      select: {
        id: true,
        name: true,
        bkashEnabled: true,
        bkashSandboxMode: true,
        bkashConfiguredAt: true,
        bkashAppKey: true,
        bkashAppSecret: true,
        bkashUsername: true,
        bkashPassword: true,
      },
    });

    const hasCredentials = !!(
      updatedStore.bkashAppKey &&
      updatedStore.bkashAppSecret &&
      updatedStore.bkashUsername &&
      updatedStore.bkashPassword
    );

    return createSuccessResponse({
      message: 'bKash settings updated successfully',
      storeId: updatedStore.id,
      enabled: updatedStore.bkashEnabled,
      sandboxMode: updatedStore.bkashSandboxMode,
      configuredAt: updatedStore.bkashConfiguredAt,
      hasCredentials,
    });
  }
);

// DELETE: Remove store-specific bKash credentials (revert to platform defaults)
export const DELETE = apiHandler(
  { permission: 'store:settings:write' },
  async (request: NextRequest, context) => {
    const { id: storeId } = await (context as RouteContext).params;

    // Verify store exists
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    // Clear store-specific credentials
    await prisma.store.update({
      where: { id: storeId },
      data: {
        bkashAppKey: null,
        bkashAppSecret: null,
        bkashUsername: null,
        bkashPassword: null,
        bkashConfiguredAt: null,
        bkashEnabled: false,
      },
    });

    return createSuccessResponse({
      message: 'bKash credentials removed. Store will use platform defaults if available.',
      storeId,
    });
  }
);
