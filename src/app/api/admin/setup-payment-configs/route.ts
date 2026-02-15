/**
 * Admin API to create payment configurations for all organizations
 * GET /api/admin/setup-payment-configs
 */

import { NextResponse } from 'next/server';
import { getServerSession as _getServerSession } from 'next-auth';
import { authOptions as _authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    // Temporary setup route - remove authentication check for initial setup
    // TODO: Re-enable auth check after initial setup
    /*
    const session = await getServerSession(authOptions);
    
    // Only allow super admins
    if (!session?.user?.isSuperAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized - Super admin access required' },
        { status: 403 }
      );
    }
    */

    const storeId = process.env.SSLCOMMERZ_STORE_ID || 'codes69458c0f36077';
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD || 'codes69458c0f36077@ssl';

    // Get all organizations
    const organizations = await prisma.organization.findMany({
      include: {
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        paymentConfigurations: {
          where: {
            gateway: 'SSLCOMMERZ',
          },
        },
      },
    });

    const results = [];

    for (const org of organizations) {
      const hasSSLCommerz = org.paymentConfigurations.some((c: { gateway?: string | null }) => c.gateway === 'SSLCOMMERZ');
      
      if (hasSSLCommerz) {
        results.push({
          organization: org.name,
          status: 'already_exists',
          store: org.store?.name || null,
        });
      } else {
        const config = await prisma.paymentConfiguration.create({
          data: {
            organizationId: org.id,
            gateway: 'SSLCOMMERZ',
            isActive: true,
            isTestMode: true,
            config: JSON.stringify({
              storeId: storeId,
              storePassword: storePassword,
            }),
          },
        });
        
        results.push({
          organization: org.name,
          status: 'created',
          configId: config.id,
          store: org.store?.name || null,
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Payment configurations setup complete',
      results,
    });

  } catch (error) {
    console.error('Setup payment configs error:', error);
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to setup payment configs' 
      },
      { status: 500 }
    );
  }
}
