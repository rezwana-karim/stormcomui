// src/app/api/orders/stream/route.ts
// Server-Sent Events endpoint for real-time order updates
// Uses ReadableStream to push order updates to connected clients

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// SSE check interval in milliseconds (how often to check for new orders)
const CHECK_INTERVAL = 5000; // 5 seconds

// Maximum connection duration before client should reconnect (30 minutes)
const MAX_CONNECTION_DURATION = 30 * 60 * 1000;

// Simple in-memory cache for store access checks (same as check-updates)
const storeAccessCache = new Map<string, { hasAccess: boolean; timestamp: number }>();
const CACHE_TTL = 60000; // 1 minute cache

async function checkStoreAccess(userId: string, storeId: string): Promise<boolean> {
  const cacheKey = `${userId}:${storeId}`;
  const cached = storeAccessCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.hasAccess;
  }
  
  const accessCheck = await prisma.$queryRaw<{ hasAccess: boolean }[]>`
    SELECT EXISTS(
      SELECT 1 FROM "User" WHERE id = ${userId} AND "isSuperAdmin" = true
      UNION ALL
      SELECT 1 FROM "StoreStaff" WHERE "userId" = ${userId} AND "storeId" = ${storeId} AND "isActive" = true
      UNION ALL
      SELECT 1 FROM "Membership" m 
      JOIN "Organization" o ON m."organizationId" = o.id 
      JOIN "Store" s ON s."organizationId" = o.id 
      WHERE m."userId" = ${userId} AND s.id = ${storeId}
    ) as "hasAccess"
  `;
  
  const hasAccess = accessCheck[0]?.hasAccess ?? false;
  storeAccessCache.set(cacheKey, { hasAccess, timestamp: Date.now() });
  
  return hasAccess;
}

interface OrderUpdate {
  type: 'new_orders' | 'heartbeat' | 'connected' | 'error';
  data?: {
    newOrdersCount?: number;
    latestOrderCreatedAt?: string | null;
    orders?: Array<{
      id: string;
      orderNumber: string;
      status: string;
      totalAmount: number;
      customerName: string;
      createdAt: string;
    }>;
  };
  message?: string;
  timestamp: string;
}

function formatSSEMessage(event: OrderUpdate): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

/**
 * GET /api/orders/stream
 * Server-Sent Events endpoint for real-time order updates
 * 
 * Query Parameters:
 * - storeId: string (CUID) - Required
 * 
 * Events:
 * - connected: Initial connection confirmation
 * - new_orders: When new orders are detected
 * - heartbeat: Keep-alive signal (every 30 seconds)
 * - error: Error notifications
 * 
 * The client should use EventSource API to connect:
 * ```typescript
 * const eventSource = new EventSource(`/api/orders/stream?storeId=${storeId}`);
 * eventSource.onmessage = (event) => {
 *   const data = JSON.parse(event.data);
 *   // Handle update
 * };
 * ```
 */
export async function GET(request: NextRequest) {
  // Authenticate user
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Get storeId from query params
  const { searchParams } = new URL(request.url);
  const storeId = searchParams.get('storeId');

  if (!storeId) {
    return new Response(
      JSON.stringify({ error: 'storeId is required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Verify store access
  const hasAccess = await checkStoreAccess(session.user.id, storeId);
  if (!hasAccess) {
    return new Response(
      JSON.stringify({ error: 'Access denied' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const userId = session.user.id;
  let lastCheckedAt = new Date();
  const connectionStartTime = Date.now();
  let isActive = true;

  // Create a readable stream for SSE
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      // Send initial connected message
      const connectedMessage: OrderUpdate = {
        type: 'connected',
        message: 'Connected to order stream',
        timestamp: new Date().toISOString(),
      };
      controller.enqueue(encoder.encode(formatSSEMessage(connectedMessage)));

      // Heartbeat counter (send heartbeat every 30 seconds)
      let heartbeatCounter = 0;

      // Check for updates periodically
      const checkForUpdates = async () => {
        if (!isActive) return;

        try {
          // Check if connection has exceeded max duration
          if (Date.now() - connectionStartTime > MAX_CONNECTION_DURATION) {
            const reconnectMessage: OrderUpdate = {
              type: 'error',
              message: 'Connection duration exceeded. Please reconnect.',
              timestamp: new Date().toISOString(),
            };
            controller.enqueue(encoder.encode(formatSSEMessage(reconnectMessage)));
            controller.close();
            isActive = false;
            return;
          }

          // Re-verify store access periodically
          const stillHasAccess = await checkStoreAccess(userId, storeId);
          if (!stillHasAccess) {
            const accessDeniedMessage: OrderUpdate = {
              type: 'error',
              message: 'Access revoked',
              timestamp: new Date().toISOString(),
            };
            controller.enqueue(encoder.encode(formatSSEMessage(accessDeniedMessage)));
            controller.close();
            isActive = false;
            return;
          }

          // Check for new orders since last check
          const result = await prisma.Order.aggregate({
            where: {
              storeId,
              createdAt: {
                gt: lastCheckedAt,
              },
            },
            _count: {
              id: true,
            },
            _max: {
              createdAt: true,
            },
          });

          const newOrdersCount = result._count.id;

          if (newOrdersCount > 0) {
            // Fetch the new orders for details
            const newOrders = await prisma.Order.findMany({
              where: {
                storeId,
                createdAt: {
                  gt: lastCheckedAt,
                },
              },
              select: {
                id: true,
                orderNumber: true,
                status: true,
                totalAmount: true,
                createdAt: true,
                Customer: {
                  select: {
                    firstName: true,
                    lastName: true,
                  },
                },
              },
              orderBy: {
                createdAt: 'desc',
              },
              take: 10, // Limit to latest 10 new orders
            });

            const orderUpdate: OrderUpdate = {
              type: 'new_orders',
              data: {
                newOrdersCount,
                latestOrderCreatedAt: result._max.createdAt?.toISOString() || null,
                orders: newOrders.map((order) => ({
                  id: order.id,
                  orderNumber: order.orderNumber,
                  status: order.status,
                  totalAmount: Number(order.totalAmount),
                  customerName: order.Customer
                    ? `${order.Customer.firstName} ${order.Customer.lastName}`.trim()
                    : 'Guest',
                  createdAt: order.createdAt.toISOString(),
                })),
              },
              timestamp: new Date().toISOString(),
            };

            controller.enqueue(encoder.encode(formatSSEMessage(orderUpdate)));

            // Update last checked timestamp
            if (result._max.createdAt) {
              lastCheckedAt = result._max.createdAt;
            }
          }

          // Send heartbeat every 6th check (30 seconds = 6 * 5s)
          heartbeatCounter++;
          if (heartbeatCounter >= 6) {
            const heartbeat: OrderUpdate = {
              type: 'heartbeat',
              timestamp: new Date().toISOString(),
            };
            controller.enqueue(encoder.encode(formatSSEMessage(heartbeat)));
            heartbeatCounter = 0;
          }
        } catch (error) {
          console.error('Error in SSE stream:', error);
          // Don't close on transient errors, just log
        }

        // Schedule next check
        if (isActive) {
          setTimeout(checkForUpdates, CHECK_INTERVAL);
        }
      };

      // Start checking for updates
      setTimeout(checkForUpdates, CHECK_INTERVAL);

      // Handle client disconnect
      request.signal.addEventListener('abort', () => {
        isActive = false;
        controller.close();
      });
    },
    cancel() {
      isActive = false;
    },
  });

  // Return SSE response with appropriate headers
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Disable nginx buffering
    },
  });
}

