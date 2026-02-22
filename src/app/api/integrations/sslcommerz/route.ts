/**
 * SSLCommerz Integration API
 * Manage SSLCommerz payment gateway configuration per store
 *
 * GET  - Fetch current SSLCommerz config status (no secrets exposed)
 * POST - Save/update SSLCommerz credentials
 * DELETE - Remove SSLCommerz integration
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { encryptJsonCredential, decryptJsonCredential, isEncryptedCredential } from '@/lib/encryption';

async function getStoreOwnership(userId: string) {
  const membership = await prisma.membership.findFirst({
    where: { userId, role: { in: ['OWNER', 'ADMIN'] } },
    include: {
      organization: {
        include: { store: { select: { id: true, slug: true, name: true } } },
      },
    },
  });

  if (!membership?.organization?.store) return null;

  return {
    organizationId: membership.organizationId,
    store: membership.organization.store,
  };
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ownership = await getStoreOwnership(session.user.id);
    if (!ownership) {
      return NextResponse.json({ error: 'No store found for this account' }, { status: 404 });
    }

    const config = await prisma.paymentConfiguration.findUnique({
      where: {
        organizationId_gateway: {
          organizationId: ownership.organizationId,
          gateway: 'SSLCOMMERZ',
        },
      },
      select: {
        id: true,
        isActive: true,
        isTestMode: true,
        config: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!config) {
      return NextResponse.json({
        configured: false,
        isActive: false,
        isTestMode: true,
        hasCredentials: false,
        storeName: ownership.store.name,
      });
    }

    // Decrypt credentials if encrypted, or parse plain JSON (backward compatibility)
    let configData: Record<string, unknown> | null = null;
    
    if (config.config) {
      if (typeof config.config === 'string') {
        // Check if it's encrypted
        if (isEncryptedCredential(config.config)) {
          try {
            configData = decryptJsonCredential(config.config);
          } catch (error) {
            console.error('Failed to decrypt SSLCommerz credentials:', error);
            // Return error - don't expose encrypted data
            return NextResponse.json({ error: 'Failed to decrypt credentials' }, { status: 500 });
          }
        } else {
          // Plain JSON (backward compatibility)
          configData = JSON.parse(config.config);
        }
      } else {
        configData = config.config as Record<string, unknown>;
      }
    }
    
    const hasCredentials = !!(configData?.storeId && configData?.storePassword);

    // Mask credentials for display
    const maskedStoreId = configData?.storeId
      ? String(configData.storeId).substring(0, 4) + '****'
      : '';

    return NextResponse.json({
      configured: true,
      id: config.id,
      isActive: config.isActive,
      isTestMode: config.isTestMode,
      hasCredentials,
      maskedStoreId,
      storeName: ownership.store.name,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    });
  } catch (error) {
    console.error('[SSLCommerz Integration GET]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ownership = await getStoreOwnership(session.user.id);
    if (!ownership) {
      return NextResponse.json({ error: 'No store found for this account' }, { status: 404 });
    }

    const body = await req.json();
    const { storeId, storePassword, isTestMode, isActive } = body;

    if (!storeId || !storePassword) {
      return NextResponse.json(
        { error: 'SSLCommerz Store ID and Store Password are required' },
        { status: 400 }
      );
    }

    // Validate credential format
    if (typeof storeId !== 'string' || storeId.trim().length < 3) {
      return NextResponse.json(
        { error: 'Invalid Store ID format' },
        { status: 400 }
      );
    }

    if (typeof storePassword !== 'string' || storePassword.trim().length < 3) {
      return NextResponse.json(
        { error: 'Invalid Store Password format' },
        { status: 400 }
      );
    }

    const configPayload = {
      storeId: storeId.trim(),
      storePassword: storePassword.trim(),
    };

    // Encrypt credentials before storing in database
    const encryptedConfig = encryptJsonCredential(configPayload);

    const configuration = await prisma.paymentConfiguration.upsert({
      where: {
        organizationId_gateway: {
          organizationId: ownership.organizationId,
          gateway: 'SSLCOMMERZ',
        },
      },
      create: {
        organizationId: ownership.organizationId,
        storeId: ownership.store.id,
        gateway: 'SSLCOMMERZ',
        isActive: isActive ?? false,
        isTestMode: isTestMode ?? true,
        config: encryptedConfig,
      },
      update: {
        storeId: ownership.store.id,
        isActive: isActive ?? false,
        isTestMode: isTestMode ?? true,
        config: encryptedConfig,
      },
    });

    return NextResponse.json({
      success: true,
      id: configuration.id,
      isActive: configuration.isActive,
      isTestMode: configuration.isTestMode,
      message: 'SSLCommerz credentials saved successfully',
    });
  } catch (error) {
    console.error('[SSLCommerz Integration POST]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ownership = await getStoreOwnership(session.user.id);
    if (!ownership) {
      return NextResponse.json({ error: 'No store found for this account' }, { status: 404 });
    }

    await prisma.paymentConfiguration.deleteMany({
      where: {
        organizationId: ownership.organizationId,
        gateway: 'SSLCOMMERZ',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'SSLCommerz integration removed',
    });
  } catch (error) {
    console.error('[SSLCommerz Integration DELETE]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
