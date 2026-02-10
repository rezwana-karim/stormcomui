/**
 * Health Check API Endpoint
 * 
 * GET /api/health - System health status
 * 
 * Returns the health status of critical system components:
 * - Database connectivity
 * - Authentication system
 * - Environment configuration
 * 
 * @module api/health
 */

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface HealthCheckResult {
  timestamp: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  environment: string;
  checks: {
    database: HealthStatus;
    auth: HealthStatus;
    env: HealthStatus;
  };
  uptime: number;
}

interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  message?: string;
  responseTime?: number;
}

/**
 * GET /api/health
 * System health check
 */
export async function GET(_request: NextRequest): Promise<Response> {
  const _startTime = Date.now();
  
  const result: HealthCheckResult = {
    timestamp: new Date().toISOString(),
    status: 'healthy',
    version: process.env.npm_package_version || '0.1.0',
    environment: process.env.NODE_ENV || 'development',
    checks: {
      database: { status: 'healthy' },
      auth: { status: 'healthy' },
      env: { status: 'healthy' },
    },
    uptime: process.uptime(),
  };

  // Check database connectivity
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    result.checks.database = {
      status: 'healthy',
      responseTime: Date.now() - dbStart,
    };
  } catch (error) {
    result.checks.database = {
      status: 'unhealthy',
      message: error instanceof Error ? error.message : 'Database connection failed',
    };
    result.status = 'unhealthy';
  }

  // Check authentication system
  try {
    const authStart = Date.now();
    // Test if auth system can be initialized (doesn't require actual session)
    const session = await getServerSession(authOptions);
    result.checks.auth = {
      status: 'healthy',
      responseTime: Date.now() - authStart,
      message: session ? 'Session active' : 'Auth system operational',
    };
  } catch (error) {
    result.checks.auth = {
      status: 'unhealthy',
      message: error instanceof Error ? error.message : 'Auth system failed',
    };
    result.status = result.status === 'unhealthy' ? 'unhealthy' : 'degraded';
  }

  // Check critical environment variables
  const requiredEnvVars = [
    'DATABASE_URL',
    'NEXTAUTH_SECRET',
    'NEXTAUTH_URL',
  ];

  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    result.checks.env = {
      status: 'unhealthy',
      message: `Missing environment variables: ${missingVars.join(', ')}`,
    };
    result.status = 'unhealthy';
  } else {
    result.checks.env = {
      status: 'healthy',
      message: 'All required environment variables present',
    };
  }

  // Determine HTTP status code
  const statusCode = result.status === 'healthy' ? 200 : result.status === 'degraded' ? 207 : 503;

  return Response.json(result, {
    status: statusCode,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Content-Type': 'application/json',
    },
  });
}

/**
 * Usage:
 * 
 * Development:
 * curl http://localhost:3000/api/health
 * 
 * Production:
 * curl https://www.codestormhub.live/api/health
 * 
 * Expected response:
 * {
 *   "timestamp": "2026-01-18T...",
 *   "status": "healthy",
 *   "version": "0.1.0",
 *   "environment": "production",
 *   "checks": {
 *     "database": {
 *       "status": "healthy",
 *       "responseTime": 45
 *     },
 *     "auth": {
 *       "status": "healthy",
 *       "responseTime": 12,
 *       "message": "Auth system operational"
 *     },
 *     "env": {
 *       "status": "healthy",
 *       "message": "All required environment variables present"
 *     }
 *   },
 *   "uptime": 123456.789
 * }
 */

