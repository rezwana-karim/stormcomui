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

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Use organizationId from session - it's already been validated by auth
    const organizationId = (session.user as any).organizationId;
    const storeId = (session.user as any).storeId;

    console.log('[SSLCommerz GET] Session data:', { organizationId, storeId });

    if (!organizationId) {
      console.warn('[SSLCommerz GET] No organizationId in session');
      return NextResponse.json({ 
        error: 'No organization found - please set up your organization first',
        configured: false,
        isActive: false,
        isTestMode: true,
        hasCredentials: false,
      });
    }

    const config = await prisma.paymentConfiguration.findUnique({
      where: {
        organizationId_gateway: {
          organizationId,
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

    // Get store name
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { name: true },
    });

    return NextResponse.json({
      configured: true,
      id: config.id,
      isActive: config.isActive,
      isTestMode: config.isTestMode,
      hasCredentials,
      maskedStoreId,
      storeName: store?.name ?? 'Your Store',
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

    // Use organizationId and storeId from session - already validated by auth
    const organizationId = (session.user as any).organizationId;
    const storeId = (session.user as any).storeId;

    console.log('[SSLCommerz POST] Session data:', { 
      organizationId, 
      storeId,
      userId: session.user.id 
    });

    if (!organizationId) {
      console.error('[SSLCommerz POST] No organizationId in session');
      return NextResponse.json({ 
        error: 'No organization found for this account. Please contact support.' 
      }, { status: 404 });
    }

    const body = await req.json();
    const { storeId: sslStoreId, storePassword, isTestMode, isActive } = body;

    console.log('[SSLCommerz POST] Request body:', { 
      sslStoreId: sslStoreId ? '***' : undefined,
      hasPassword: !!storePassword,
      isTestMode,
      isActive 
    });

    if (!sslStoreId || !storePassword) {
      return NextResponse.json(
        { error: 'SSLCommerz Store ID and Store Password are required' },
        { status: 400 }
      );
    }

    // Validate credential format
    if (typeof sslStoreId !== 'string' || sslStoreId.trim().length < 3) {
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
      storeId: sslStoreId.trim(),
      storePassword: storePassword.trim(),
    };

    console.log('[SSLCommerz POST] Encrypting credentials...');
    // Encrypt credentials before storing in database
    const encryptedConfig = encryptJsonCredential(configPayload);
    console.log('[SSLCommerz POST] Credentials encrypted successfully');

    console.log('[SSLCommerz POST] Upserting configuration...');
    const configuration = await prisma.paymentConfiguration.upsert({
      where: {
        organizationId_gateway: {
          organizationId,
          gateway: 'SSLCOMMERZ',
        },
      },
      create: {
        organizationId,
        storeId: storeId || null,
        gateway: 'SSLCOMMERZ',
        isActive: isActive ?? false,
        isTestMode: isTestMode ?? true,
        config: encryptedConfig,
      },
      update: {
        storeId: storeId || null,
        isActive: isActive ?? false,
        isTestMode: isTestMode ?? true,
        config: encryptedConfig,
      },
    });

    console.log('[SSLCommerz POST] Configuration saved successfully:', configuration.id);

    return NextResponse.json({
      success: true,
      id: configuration.id,
      isActive: configuration.isActive,
      isTestMode: configuration.isTestMode,
      message: 'SSLCommerz credentials saved successfully',
    });
  } catch (error) {
    console.error('[SSLCommerz Integration POST] Error:', error);
    console.error('[SSLCommerz Integration POST] Error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const organizationId = (session.user as any).organizationId;
    const storeId = (session.user as any).storeId;

    console.log('[SSLCommerz DELETE] Session data:', { organizationId, storeId });

    if (!organizationId) {
      console.warn('[SSLCommerz DELETE] No organizationId in session');
      return NextResponse.json({ 
        error: 'No organization found for this account' 
      }, { status: 404 });
    }

    // Verify membership and role
    const membership = await prisma.membership.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId,
        },
      },
    });

    if (!membership || !['OWNER', 'ADMIN'].includes(membership.role)) {
      return NextResponse.json({ error: 'Not authorized to delete payment configuration' }, { status: 403 });
    }

    await prisma.paymentConfiguration.deleteMany({
      where: {
        organizationId,
        gateway: 'SSLCOMMERZ',
      },
    });

    console.log('[SSLCommerz DELETE] Configuration removed successfully');

    return NextResponse.json({
      success: true,
      message: 'SSLCommerz integration removed',
    });
  } catch (error) {
    console.error('[SSLCommerz Integration DELETE]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
